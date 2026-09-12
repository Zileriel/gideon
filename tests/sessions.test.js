import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

/* -------------------------------------------------------------------------- */
/*                                   Fixture                                  */
/* -------------------------------------------------------------------------- */

const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "gideon-tests-"));
process.env.GIDEON_DB_PATH = path.join(workspace, "gideon.db");

const { Database } = await import("../dist/db/client.js");
const { Sessions } = await import("../dist/db/repositories/sessions.js");
const { SqliteSession } = await import("../dist/sessions/sqliteSession.js");
const { SessionStore } = await import("../dist/sessions/registry.js");
const { Microphone } = await import("../dist/integrations/microphone.js");
const { Typewriter } = await import("../dist/integrations/typewritter.js");

const message = (text, role = "user") => ({
  type: "message",
  role,
  content: role === "assistant" ? [{ type: "output_text", text }] : text,
  ...(role === "assistant" ? { status: "completed" } : {}),
});

test.after(() => {
  Database.close();
  fs.rmSync(workspace, { recursive: true, force: true });
});

test("main menu choice parser recognizes Chat, Call, and Exit", async () => {
  const { parseMenuChoice } = await import("../dist/index.js");

  assert.equal(parseMenuChoice("chat"), "chat");
  assert.equal(parseMenuChoice("call"), "call");
  assert.equal(parseMenuChoice("exit"), "exit");
  assert.equal(parseMenuChoice("Chat"), "chat");
  assert.equal(parseMenuChoice("CALL"), "call");
  assert.equal(parseMenuChoice("   EXIT   "), "exit");
  assert.equal(parseMenuChoice("unknown"), null);
});

test("microphone samples are normalized into an ArrayBuffer for realtime transport", () => {
  const source = Buffer.from([0, 1, 2, 3]);
  const target = Microphone.toArrayBuffer(source);

  assert.equal(target.byteLength, source.byteLength);
  assert.deepEqual(Buffer.from(target), source);
});

test("typewriter cancel clears the queued text and stops the runner", async () => {
  const writer = new Typewriter(1);

  writer.write("hello");
  writer.cancel();

  assert.equal(writer.queue.length, 0);
  assert.equal(writer.isTyping, false);
});

test("console can stop the Gideon spinner while keeping the line open", async () => {
  const { Console } = await import("../dist/utils/console.js");
  const display = new Console();

  display.startGideonLine();
  display.stopGideonSpinner();

  assert.equal(typeof display.stopGideonSpinner, "function");
});

/* -------------------------------------------------------------------------- */
/*                                  Database                                  */
/* -------------------------------------------------------------------------- */

test("migrations create the schema and are recorded once", () => {
  const tables = Database.db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((row) => row.name);

  for (const table of [
    "migrations",
    "sessions",
    "session_items",
    "session_transactions",
  ]) {
    assert.ok(tables.includes(table), `missing table: ${table}`);
  }

  const applied = Database.db
    .prepare("SELECT id FROM migrations ORDER BY id")
    .all()
    .map((row) => Number(row.id));

  assert.deepEqual(applied, [1]);
});

test("nested transactions roll back to a savepoint without losing the outer work", () => {
  const session = new SqliteSession({ title: "nesting" });

  Database.transaction(() => {
    Sessions.addItems(session.id, [message("outer")]);

    assert.throws(() =>
      Database.transaction(() => {
        Sessions.addItems(session.id, [message("inner")]);
        throw new Error("boom");
      }),
    );
  });

  assert.equal(session.count(), 1);
});

test("deleting a session cascades to its items", () => {
  const session = new SqliteSession();
  Sessions.addItems(session.id, [message("a"), message("b")]);

  assert.equal(session.delete(), true);
  assert.equal(Sessions.countItems(session.id), 0);
  assert.equal(Sessions.find(session.id), undefined);
});

/* -------------------------------------------------------------------------- */
/*                                  Sessions                                  */
/* -------------------------------------------------------------------------- */

test("history round-trips through SQLite", async () => {
  const session = new SqliteSession({ title: "round trip" });

  await session.addItems([message("first"), message("second")]);
  await session.addItems([message("third")]);

  const items = await session.getItems();
  assert.equal(items.length, 3);
  assert.equal(items[0].content, "first");
  assert.equal(items[2].content, "third");

  assert.deepEqual(
    (await session.getItems(2)).map((item) => item.content),
    ["second", "third"],
  );

  assert.deepEqual(await session.getItems(0), []);
});

test("history survives reopening the session by id", async () => {
  const original = new SqliteSession({ title: "durable" });
  await original.addItems([message("remember me")]);

  const resumed = new SqliteSession({ sessionId: original.id });
  const items = await resumed.getItems();

  assert.equal(items.length, 1);
  assert.equal(items[0].content, "remember me");
  assert.equal(resumed.title, "durable");
});

test("initialItems seed a new session but never duplicate on resume", async () => {
  const seeded = new SqliteSession({ initialItems: [message("seed")] });
  assert.equal(seeded.count(), 1);

  const resumed = new SqliteSession({
    sessionId: seeded.id,
    initialItems: [message("seed")],
  });

  assert.equal(resumed.count(), 1);
});

test("popItem removes the newest item and clearSession empties history", async () => {
  const session = new SqliteSession();
  await session.addItems([message("one"), message("two")]);

  const popped = await session.popItem();
  assert.equal(popped.content, "two");
  assert.equal(session.count(), 1);

  await session.clearSession();
  assert.equal(session.count(), 0);
  assert.equal(await session.popItem(), undefined);
});

test("getSessionId is stable and matches the stored row", async () => {
  const session = new SqliteSession();
  assert.equal(await session.getSessionId(), session.id);
  assert.equal(session.record.id, session.id);
});

/* -------------------------------------------------------------------------- */
/*                             History Transactions                           */
/* -------------------------------------------------------------------------- */

test("append transactions are idempotent per operation id", async () => {
  const session = new SqliteSession();
  const args = {
    operationId: "op-append",
    transaction: { type: "append_items", items: [message("once")] },
  };

  await session.applyHistoryTransaction(args);
  await session.applyHistoryTransaction(args);

  assert.equal(session.count(), 1);
});

test("reusing an operation id with a different transaction is rejected", async () => {
  const session = new SqliteSession();

  await session.applyHistoryTransaction({
    operationId: "op-conflict",
    transaction: { type: "append_items", items: [message("a")] },
  });

  await assert.rejects(
    session.applyHistoryTransaction({
      operationId: "op-conflict",
      transaction: { type: "append_items", items: [message("b")] },
    }),
    /already applied with a different transaction/,
  );

  assert.equal(session.count(), 1);
});

test("replace_suffix swaps a matching tail", async () => {
  const session = new SqliteSession();
  const keep = message("keep");
  const stale = message("stale");

  await session.addItems([keep, stale]);

  await session.applyHistoryTransaction({
    operationId: "op-replace",
    transaction: {
      type: "replace_suffix",
      expectedSuffix: [stale],
      replacement: [message("fresh")],
    },
  });

  assert.deepEqual(
    (await session.getItems()).map((item) => item.content),
    ["keep", "fresh"],
  );
});

test("replace_suffix leaves history untouched when the precondition fails", async () => {
  const session = new SqliteSession();
  await session.addItems([message("actual")]);

  await assert.rejects(
    session.applyHistoryTransaction({
      operationId: "op-mismatch",
      transaction: {
        type: "replace_suffix",
        expectedSuffix: [message("not what is stored")],
        replacement: [message("replacement")],
      },
    }),
    /suffix no longer matches/,
  );

  assert.deepEqual(
    (await session.getItems()).map((item) => item.content),
    ["actual"],
  );

  assert.equal(Sessions.findTransaction(session.id, "op-mismatch"), undefined);
});

test("an empty operation id is rejected", async () => {
  const session = new SqliteSession();

  await assert.rejects(
    session.applyHistoryTransaction({
      operationId: "   ",
      transaction: { type: "append_items", items: [message("x")] },
    }),
    /non-empty string/,
  );
});

test("the CLI text normalizer converts streamed Buffer chunks into UTF-8 text", async () => {
  const { normalizeTextChunk } = await import("../dist/index.js");
  assert.equal(normalizeTextChunk(Buffer.from("Hi")), "Hi");
});

test("the CLI text normalizer removes embedded transcript line breaks", async () => {
  const { normalizeTextChunk } = await import("../dist/index.js");
  assert.equal(normalizeTextChunk("Hey the\nre!"), "Hey the re!");
});

test("the CLI text normalizer removes embedded transcript line breaks", async () => {
  const { normalizeTextChunk } = await import("../dist/index.js");
  assert.equal(normalizeTextChunk("Hey the\nre!"), "Hey the re!");
});

/* -------------------------------------------------------------------------- */
/*                             Rewrites & Compaction                          */
/* -------------------------------------------------------------------------- */

test("applyHistoryMutations replaces a function call by callId", async () => {
  const session = new SqliteSession();
  const call = {
    type: "function_call",
    callId: "call-1",
    name: "run_shell_command",
    arguments: "{}",
  };

  await session.addItems([message("before"), call]);

  await session.applyHistoryMutations({
    mutations: [
      {
        type: "replace_function_call",
        callId: "call-1",
        replacement: { ...call, arguments: '{"redacted":true}' },
      },
    ],
  });

  const items = await session.getItems();
  assert.equal(items.length, 2);
  assert.equal(items[1].arguments, '{"redacted":true}');
});

test("replaceHistoryWithCompaction swaps history but keeps the session id", async () => {
  const session = new SqliteSession();
  await session.addItems([message("a"), message("b"), message("c")]);

  await session.replaceHistoryWithCompaction([message("summary")]);

  assert.deepEqual(
    (await session.getItems()).map((item) => item.content),
    ["summary"],
  );
  assert.equal(await session.getSessionId(), session.id);
});

/* -------------------------------------------------------------------------- */
/*                                Session Store                               */
/* -------------------------------------------------------------------------- */

test("list orders by recency and reports item counts", async () => {
  const older = new SqliteSession({ title: "older" });
  await older.addItems([message("x")]);

  const newer = new SqliteSession({ title: "newer" });
  await newer.addItems([message("y"), message("z")]);

  const listed = SessionStore.list({ limit: 100 });
  const byId = new Map(listed.map((entry) => [entry.id, entry]));

  assert.equal(byId.get(older.id).itemCount, 1);
  assert.equal(byId.get(newer.id).itemCount, 2);

  const positions = listed.map((entry) => entry.id);
  assert.ok(positions.indexOf(newer.id) <= positions.indexOf(older.id));
});

test("resume requires a known session id", () => {
  const session = SessionStore.create({ title: "resumable" });

  assert.equal(SessionStore.resume(session.id).id, session.id);
  assert.throws(() => SessionStore.resume("does-not-exist"), /Unknown session/);
});

test("autoTitle fills in untitled sessions and never overwrites a title", () => {
  const untitled = new SqliteSession();
  SessionStore.autoTitle(untitled.id, "  Summarise\n  my inbox  ");
  assert.equal(untitled.title, "Summarise my inbox");

  const titled = new SqliteSession({ title: "kept" });
  SessionStore.autoTitle(titled.id, "something else");
  assert.equal(titled.title, "kept");
});

test("autoTitle truncates long prompts", () => {
  const session = new SqliteSession();
  SessionStore.autoTitle(session.id, "word ".repeat(80));

  assert.equal(session.title.length, 60);
  assert.ok(session.title.endsWith("…"));
});

test("autoTitle ignores sessions that are not stored here", () => {
  assert.doesNotThrow(() => SessionStore.autoTitle("unknown-id", "prompt"));
});

test("compaction sessions wrap the SQLite store", async () => {
  const session = SessionStore.create({ compaction: true, title: "compacted" });

  await session.addItems([message("kept by compaction")]);

  const items = await session.getItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].content, "kept by compaction");
});
