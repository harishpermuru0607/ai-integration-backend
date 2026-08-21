# AI Integration Backend

An Express backend for conversational AI with PostgreSQL persistence, OpenAI Responses API integration, Server-Sent Events streaming, retries, an in-memory request queue, and token-bucket throttling.

## Architecture

Requests enter Express through route modules and controllers. Controllers validate input and coordinate the conversation service for PostgreSQL persistence. The AI service owns queueing, token acquisition, and provider selection. Providers implement the `LLMProvider` contract, so another provider can be added without changing routes or controllers.

## Folder Structure

```text
src/
  app.js                         Express middleware and routes
  server.js                      PostgreSQL readiness and server startup
  config/env.js                  Environment loading and validation
  controllers/                   HTTP request handlers
  db/                            PostgreSQL pool and schema
  middleware/                    404 and centralized error handling
  providers/                     LLM abstraction and OpenAI implementation
  routes/                        Express route definitions
  services/                      AI orchestration and conversations
  utils/                         Queue, retry, and token bucket utilities
```

## Prerequisites

- Node.js 20 or newer
- PostgreSQL 15 or newer
- An OpenAI API key when `LLM_PROVIDER=openai`

## Installation

In VS Code PowerShell:

```powershell
npm install
Copy-Item .env.example .env
```

Create a database (using `psql` or pgAdmin), then run the schema without dropping existing data:

```powershell
createdb -U postgres ai_backend
psql -U postgres -d ai_backend -f src/db/schema.sql
```

The SQL uses `IF NOT EXISTS` and does not destroy existing tables or rows.

## Environment Variables

Set these in `.env`. Never commit `.env` or print its values in logs.

```text
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/ai_backend
LLM_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
AI_SYSTEM_PROMPT=You are a helpful AI assistant.
AI_TIMEOUT_MS=30000
AI_MAX_RETRIES=3
AI_INITIAL_RETRY_DELAY_MS=500
RATE_LIMIT_CAPACITY=10
RATE_LIMIT_REFILL_RATE=2
QUEUE_CONCURRENCY=3
QUEUE_MAX_SIZE=100
```

`DATABASE_URL` and `OPENAI_API_KEY` are required for the selected OpenAI provider. Numeric settings are validated at startup.

## Start

```powershell
npm run dev
```

For production-style startup:

```powershell
npm start
```

Startup verifies PostgreSQL with `SELECT 1` before listening. The server exits clearly when the database is unavailable or credentials are incorrect.

## API

### Health

```http
GET /health
```

Returns `{ "status": "ok", "service": "ai-integration-backend" }`.

### Chat

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/chat `
  -ContentType 'application/json' `
  -Body '{"message":"Hello"}'
```

Response:

```json
{"conversation_id":"uuid","response":"..."}
```

Continue a conversation with `conversation_id`. Set `stream` to `true` for SSE:

```powershell
curl.exe -N -X POST http://localhost:3000/chat `
  -H "Content-Type: application/json" `
  -d '{"message":"Explain Node.js","stream":true}'
```

Streaming emits `token` events and one final `done` event containing the conversation ID. A completed response is stored only after the stream finishes. Disconnecting the client aborts upstream work and does not store partial assistant text.

### Conversations

```powershell
curl.exe http://localhost:3000/conversations/CONVERSATION_ID
curl.exe -X DELETE http://localhost:3000/conversations/CONVERSATION_ID
```

The GET response contains the conversation and chronologically ordered messages. DELETE returns HTTP 204 and deletes messages through the foreign-key cascade. Invalid UUIDs return HTTP 400; valid but unknown IDs return HTTP 404.

### Summarize

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/summarize `
  -ContentType 'application/json' `
  -Body '{"text":"Text to summarize"}'
```

## Reliability and Limits

- Retry uses exponential backoff plus jitter for network failures, HTTP 408, 409, 429, and 5xx responses. Authentication and other normal 4xx errors are not retried.
- LLM calls use the configured timeout and retry count. Exhausted calls return a generic HTTP 503 response without internal details or credentials.
- The queue limits active LLM work with `QUEUE_CONCURRENCY` and rejects excess waiting work with HTTP 503.
- The token bucket waits for available tokens instead of immediately issuing more LLM requests.
- Queue and token-bucket state are in memory and apply to one server instance. Use Redis or another shared coordination system for multiple replicas.

## Provider Abstraction

Implement `generateChatResponse`, `streamChatResponse`, and `summarize` in a new provider extending `LLMProvider`, then add provider construction in `src/services/ai.service.js`. Routes and controllers remain unchanged.

## Security and Error Handling

Helmet, CORS, a JSON body limit, Zod validation, UUID validation, centralized JSON errors, and production-safe error responses are enabled. Database passwords, API keys, and stack traces are not returned to clients.

## Production Recommendations

- Use a secret manager and rotate any key that has been exposed.
- Restrict CORS to known origins and put the service behind TLS.
- Replace in-memory queue/rate limiting with shared infrastructure when scaling horizontally.
- Add structured logging, metrics, request authentication, and database backups.
- Set a model and token policy appropriate for your budget and privacy requirements.
