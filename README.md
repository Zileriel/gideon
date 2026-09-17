# Gideon Agent

Gideon - desktop AI assistant framework.

## Installation

Install Gideon from npm:

```bash
npm install gideon
```

### Environment

Gideon requires an OpenAI API key to be available through the `OPENAI_API_KEY` environment variable.

**Windows (PowerShell):**

```powershell
$env:OPENAI_API_KEY="your-api-key"
```

**Linux / macOS:**

```bash
export OPENAI_API_KEY="your-api-key"
```

### Run

After setting the API key, you can run Gideon with Node.js:

```bash
npx gideon
```

Or use it from your own application:

```typescript
import { Gideon } from "gideon";

const result = await Gideon.run("Hello, Gideon!");

console.log(result);
```

## Sessions

Sessions give Gideon conversation memory. They are stored in SQLite, so history
survives restarts.

```typescript
import { Gideon } from "gideon";

const session = Gideon.createSession({ title: "Inbox triage" });

await Gideon.run("Summarise my inbox", { session });
await Gideon.run("Now draft a reply to the first one", { session });
```

Reattach later using the session id:

```typescript
const session = Gideon.resumeSession(id);
```

Untitled sessions are labelled automatically from the first prompt.

### Managing sessions

```typescript
Gideon.listSessions({ limit: 20 });
Gideon.renameSession(id, "New title");
Gideon.deleteSession(id);
```

### Compaction

Long conversations can be summarised server-side through
`OpenAIResponsesCompactionSession` instead of growing without bound:

```typescript
const session = Gideon.createSession({ compaction: true });
```

## Database

Gideon uses SQLite through Node's built-in `node:sqlite` module, so there is no
native dependency to compile. The database file defaults to
`~/.gideon/gideon.db` and is created on first use, along with any missing
parent directories.

Override the location with `GIDEON_DB_PATH`, or set it to `:memory:` for an
ephemeral store:

```bash
GIDEON_DB_PATH=./gideon.db npx gideon
```

Migrations live in [src/db/migrations/](src/db/migrations/) and run
automatically when the connection is opened. To change the schema, add a new
migration and register it in
[src/db/migrations/registry.ts](src/db/migrations/registry.ts) — never edit a
migration that has already shipped, or databases in the field will drift from
fresh installs.

## Tests

```bash
npm test
```

## Tools

- **built-in/**
  - code_interpreter
  - file_search
  - image_generation
  - tool_search
  - web_search
- **terminal/**
  - get_terminal_output
  - kill_terminal
  - run_in_terminal
  - send_to_terminal
- **computer_use/**
  - screenshot
  - click
  - doubleClick
  - scroll
  - type
  - wait
  - move
  - keypress
  - drag
- **editor/**
  - create_file
  - update_file
  - delete_file
- **shell/**
  - run_shell_command

## Backlog

- [ ] Fix riot endpoints
- [x] Implement Coder and Designer loops, communication with the main agent
- [x] Add figma-mcp-bridge instead of open-pencil
- [x] Implement interruption handling 'ask_questions' tool with 'onQuestion' callback subscription from Gideon class.
- [x] Add a retry implementation upon reaching rate limits, use ('retry-after-ms') property.s
- [x] Implement context
- [x] Task planning tool (done / in progress / next / blocked)
- [x] Implement memories
- [x] Connect invoice generator tool
- [x] Add TTS and STT tools
- [x] Implement task scheduler
- [x] Implement mail integrations
- [x] Implement console application wrapper arround gideon
- [x] Implement realtime mode with wake word.
- [x] Wire up the database
- [x] Implement sessions (OpenAIResponsesCompactionSession)
- [x] Implement security layer
- [x] Implement windows notification integration
- [x] Implement file attachments
- [x] Implement stream cancellation and message queuing
- [x] Implement Commands system.
- [x] Add descriptions to tool arguments
- [x] Implement Design MCP server tools
- [x] Add Claude models using aisdk(anthropic("claude-sonnet-4-5"));
- [x] Add dedicated coder agent and delegate from gideon
- [x] Add Coder and Designer instructions
- [x] Add prompt caching
