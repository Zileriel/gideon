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

- [ ] Implement sessions (OpenAIResponsesCompactionSession)
- [ ] Implement memories
- [ ] Add TTS and STT tools
- [x] Implement security layer
- [ ] Implement mail and calendar integrations
- [ ] Implement task scheduler
- [ ] Implement windows notification integration
- [ ] Implement realtime mode with wake word.
- [ ] Connect invoice generator tool
- [x] Implement file attachments
- [x] Implement stream cancellation and message queuing
- [ ] Implement Commands system.
- [ ] Add descriptions to tool arguments
- [ ] Wire up the database
- [x] Implement Design MCP server tools
- [ ] Add Claude models using aisdk(anthropic("claude-sonnet-4-5"));
- [ ] Add dedicated coder agent and delegate from gideon
- [ ] Implement prompt caching and batch processing for cost optimizations
- [ ] Take API key as input and save it in env
- [ ] Add Coder and Designer instructions
