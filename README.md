# API Agent

A minimal web-based conversational API agent built with Node.js and browser-native JavaScript. No Agent framework, database, frontend framework, or provider SDK is required.

## Requirements

- Node.js 20+
- An LLM provider exposing an OpenAI-compatible Chat Completions endpoint with tool calling
- Your API base URL and (optionally) API bearer token

## Run

```bash
cp .env.example .env
# Edit .env and set LLM_BASE_URL, LLM_API_KEY, LLM_MODEL,
# API_BASE_URL and API_TOKEN.
npm start
```

Open http://localhost:3000.

## Switch model providers

Change `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` in `.env`. The provider must support `/chat/completions` and OpenAI-style `tools` / `tool_calls`; compatibility varies by provider and model.

## Connect your API

Edit `src/tools/api-tools.js`. The included user CRUD endpoints are examples, not assumptions about your real API. For every tool, define its description and JSON parameter schema in `toolDefinitions`, then implement its server-side mapping in `definitions`. Mark data-changing tools with `write: true` so the UI asks for confirmation.

The model can choose only registered tools. It cannot choose arbitrary URLs, HTTP methods, headers, or credentials. The API client restricts requests to the configured API origin.

## Safety and MVP limitations

- Create/update/delete tools require explicit confirmation before execution.
- Never expose `.env`, LLM keys, or API tokens to the browser. Do not commit `.env`.
- Configure authentication, authorization, CORS, rate limiting, audit logs, and HTTPS before exposing this app beyond local development.
- Conversations are stored in server memory and disappear when the process restarts. There is no database.
- Example API routes and payloads must be adapted to your actual API contract.
- Confirmation is not a substitute for per-user authorization.
- This MVP uses non-streaming model responses and in-memory conversation storage.
