# API Agent

A minimal web-based conversational API agent. The first MVP demonstrates one complete natural-language-to-API workflow: extract user fields, preview a request, ask for confirmation, call the API, and explain the actual response.

## First MVP: Create a user

The app is preconfigured for JSONPlaceholder:

- Method: `POST`
- Endpoint: `https://jsonplaceholder.typicode.com/users`
- Required fields: `name`, `username`, `email`
- Optional fields: `phone`, `website`
- `age` is not part of JSONPlaceholder's User schema and is intentionally not sent.

Example prompt:

> Create Alex Chen, username alexchen, email alex@example.com, and phone 123456789.

The agent extracts the fields and displays the exact HTTP method, endpoint, and JSON body. Nothing is sent until the user confirms. After the request, the model receives the API response and summarizes the returned fields and ID.

**Important:** JSONPlaceholder is a fake testing API. A successful POST returns a simulated created-user response; it does not persist the new user for later retrieval. See the [official guide](https://jsonplaceholder.typicode.com/).

## Requirements

- Node.js 20+
- An LLM provider exposing an OpenAI-compatible Chat Completions endpoint with tool calling

## Run

```bash
cp .env.example .env
# Set LLM_BASE_URL, LLM_API_KEY, and LLM_MODEL in .env.
npm start
```

Open http://localhost:3000.

## Switch model providers

Change `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` in `.env`. The provider/model must support `/chat/completions` and OpenAI-style `tools` / `tool_calls`; compatibility varies.

## Project scope

This MVP intentionally exposes only the `createUser` tool. The tool schema and server-side mapping live in `src/tools/api-tools.js`; the assistant instructions live in `src/agent/conversations.js`.

## Safety and limitations

- The exact write request is shown to the user and requires explicit confirmation.
- The model can call only the registered tool; it cannot choose arbitrary URLs, methods, headers, or credentials.
- API credentials stay on the server. Never commit `.env`.
- Conversations and pending confirmations are held in server memory and disappear on restart.
- This is a local-development MVP, not ready for public deployment. Add authentication, per-user authorization, CSRF protection, rate limiting, audit logs, and HTTPS before exposing it to the internet.
- Use a production API with appropriate access controls before sending real personal data.
