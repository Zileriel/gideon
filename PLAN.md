# Gideon Agent — Development Plan

Stack: **Node.js**, **SQLite**

---

## Step 1 — Project Structure

```plaintext
gideon-agent/
├── src/
│   ├── core/
│   │   ├── agent.js
│   │   ├── openai.js
│   │   ├── modes.js
│   │   ├── instructions.js
│   │   ├── sessions.js
│   │   ├── memories.js
│   │   ├── commands.js
│   │   ├── skills.js
│   │   └── subagents.js
│   │
│   ├── tools/
│   │   ├── ai/
│   │   └── system/
│   │
│   ├── integrations/
│   │   ├── notifications.js
│   │   └── scheduler.js
│   │
│   ├── db/
│   │   ├── client.js
│   │   ├── migrations/
│   │   └── repositories/
│   │
│   └── api/
│       ├── server.js
│       └── routes/
│
├── tests/
├── package.json
├── README.md
└── PLAN.md
```

Rules:

- **Nothing talks to SQLite except `db/repositories/*`.** `core/sessions.js` calls `sessionRepo`, it doesn't write SQL itself. This is the boundary that keeps the DB swappable and keeps logic out of query strings.
- **`tools/ai` vs `tools/system` stays split from day one.** AI tools are function-calling tools the model invokes mid-conversation. System tools are capabilities external apps call directly. Different consumers, different contracts.
- If a file in `core/` grows past a few hundred lines and starts doing two jobs, split it.

---

## Step 2 — Foundation Features, In Order

This order is deliberate: **first make Gideon able to talk to OpenAI and get something back, before building any infrastructure around it.** Nothing else matters if that doesn't work.

1. **OpenAI client (`core/openai.js`)**
    Send a hardcoded prompt, get a response back, log it. No sessions, no config, no tools yet. This proves the core loop works before anything is built on top of it. Pull the API key from an environment variable for this step only — it moves into the config table in the next step.

2. **DB + Config**
    DB + Config — two tables, not one, because config isn't all the same shape Some settings are global (one value for the whole install). Some are per-agent (the main Gideon agent and every sub-agent each have their own). Don't force both into a single key-value table.

   ```sql
   CREATE TABLE config (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   ```

   Belongs here: OpenAI API key, integration credentials (Gmail etc.), private-mode default, global memory on/off, and a tool **registry** — a system-wide enabled/disabled kill switch per tool (e.g. someone turns off the invoice generator entirely, for every agent). `configRepo.js` handles get/set.

   **Per-agent config** — lives on the `agents` table (create it now, seed one row for the main Gideon agent; Step 2.10 extends this table for sub-agents rather than building a new one):

   ```sql
   CREATE TABLE agents (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     is_main INTEGER NOT NULL DEFAULT 0,
     mode TEXT NOT NULL DEFAULT 'auto',      -- fast | smart | auto
     tools TEXT NOT NULL DEFAULT '[]',       -- JSON array of tool names this agent may call
     instructions_ref TEXT,                  -- points at an instructions row/file
     context TEXT,
     created_at TEXT NOT NULL
    );
    ```

    Mode and tool selection are per-agent — each sub-agent picks its own mode and its own subset of tools. The global tool registry in `config` and the per-agent `tools` list work together: a tool has to be enabled globally *and* included in an agent's list before that agent can call it. `agentRepo.js` handles this table; `core/modes.js` and `core/subagents.js` read through it, not `configRepo`.

    Nothing reads `process.env` after this step except a one-time bootstrap check for the DB file location. `openaiClient.js` pulls its key from `configRepo` (global), not the environment.

3. **Instructions system**
   One system instructions row/file, plus the ability to attach extra instructions per agent (main Gideon agent or a sub-agent). Store as rows in a `instructions` table or flat files referenced by path — pick one, don't do both.

4. **Mode routing (`core/modes.js`)**
   Fast / Smart / Auto → model + tool list. A lookup object is enough. Auto is default.

5. **Sessions**
   `sessions` table (id, created_at, agent_id) + `messages` table (session_id, role, content, created_at). CRUD through `sessionRepo`. This is what makes conversation history persistent per session.

6. **Memories**
   `memories` table (id, content, source, created_at) — source is one of `user`, `app`, `agent`. Global, not scoped to a session.

7. **Private mode**
   A boolean flag passed into the agent call. When true: skip session creation, skip message writes, skip memory writes. Wire this check at the top of `core/agent.js` so it's one gate, not scattered checks in five places.

8. **Commands**
   `core/commands.js` — a registry keyed by consuming app, mapping command strings (`/setup`) to a prompt template. Executing a command just feeds that prompt into the normal agent flow.

9. **Skills**
   `core/skills.js` — each skill has a description; before running a prompt, check descriptions against the prompt and decide what to load into context. Start simple (keyword or embedding match), don't over-engineer this on day one.

10. **Sub-agents**
    `core/subagents.js` — define name, model, instructions, tools, context. A sub-agent call runs through the same `agent.js` orchestration, just with a different config bundle. Sub-agents can share a session ID with the main agent or get their own.

Do not start Step 3 until 1–7 work end to end with a real test: send a prompt, get a response, see it persisted in the sessions table, confirm private mode actually skips persistence.

---

## Step 3 — Windows Notifications

- `integrations/notifications.js`. Expose it as a system tool (external app can trigger one directly).
- This is the first OS-level integration — the pattern here is what Scheduler and future integrations (mail/calendar) will copy.

---

## Step 4 — AI Tools

- Build out `tools/ai/` fully. One file per tool, each toggleable via the `config` table (per-tool `enabled` flag).
- Connect the invoice generator tool here if it's ready.
- Keep `tools/system/` untouched in this step — that's a different consumer contract, don't blend them.

---

## Step 5 — Scheduler

- `integrations/scheduler.js`. Depends on Commands (Step 2.8) and AI Tools (Step 4) already existing, since scheduled jobs will trigger one or the other.

---

## Backlog (Do Not Start Yet)

Out of scope until Steps 0–5 are done and tested:

- Stream-only mode (emit events, consumer decides whether to subscribe or wait for final output)
- TTS / STT tools
- Security layer
- Mail and calendar integrations
- Realtime mode with wake word
- Model configs (temperature, etc. adjustable per agent)
- File attachments
- Removing the Ask/Agent/Imagine mode split
- Stream cancellation + message queuing
- Third-party connectors (Gmail, etc.)

Two backlog items already overlap with the numbered steps — dynamic sub-agent creation overlaps Step 2.10, and the "commands system" backlog item overlaps Step 2.8. When you get there, check what Step 2 already built before writing it again.

---

## Constraints That Apply at Every Step

- **Config lives in SQLite.** Not JSON, not `.env` beyond the initial bootstrap. One table, one repository, everything reads through it.
- **No SQL outside `db/repositories/`.**
- **No duplicate logic.** If you're about to write something that feels familiar, go check `core/` and `tools/` first.
- **`tools/ai` and `tools/system` never merge.**
- **Offline-only DB.** Gideon never exposes raw DB contents to external apps — only through the `api/routes/` contracts.
