# Chatbot Platform

A project-based AI workspace for creating focused agents, attaching text knowledge, and holding streamed conversations. Each account owns its projects, system instructions, files, and message history.

## Features

- Email/password authentication with secure HTTP-only JWT cookies
- Custom agents and disposable quick chats
- Per-project system instructions
- Streamed OpenRouter responses with retry handling
- Provider timeouts, disconnect cancellation, and sanitized errors
- TXT, Markdown, CSV, and JSON knowledge uploads
- Project ownership enforcement on every protected API route
- PostgreSQL-backed authentication and chat rate limits
- Responsive light/dark interface with accessible recovery states
- Offline draft preservation, session-expiry recovery, upload progress, and action feedback
- Real HTTP API integration tests against an isolated PostgreSQL database

## Stack

- Next.js 16 App Router and React 19
- TypeScript and Tailwind CSS 4
- PostgreSQL with Prisma 7 and the PostgreSQL adapter
- OpenRouter for model inference
- Node's built-in test runner

## Requirements

- Node.js 20.9 or newer
- npm
- PostgreSQL database; Neon works well
- OpenRouter account and API key

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local environment configuration:

   ```bash
   cp .env.example .env
   ```

3. Replace every placeholder in `.env`. Use separate PostgreSQL targets for `DATABASE_URL` and `TEST_DATABASE_URL`.

4. Apply application migrations:

   ```bash
   npx prisma migrate deploy
   ```

5. Start development:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Application PostgreSQL connection used by Prisma |
| `TEST_DATABASE_URL` | For API tests | Separate disposable database or branch |
| `JWT_SECRET` | Yes | Signs authentication tokens stored in HTTP-only cookies |
| `OPENROUTER_API_KEY` | Yes | Authenticates model requests |
| `OPENROUTER_MODEL` | Yes | Selects the OpenRouter model |
| `OPENROUTER_TIMEOUT_MS` | No | Provider request deadline; defaults to 45 seconds |
| `NEXT_PUBLIC_APP_URL` | Production | Builds absolute metadata and social-preview URLs |

Never commit real environment files, connection strings, JWT secrets, or API keys. The repository only permits `.env.example` templates.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run test:ui` | Run UI and source-contract tests |
| `npm run test:api` | Migrate the isolated test DB, build Next, run real HTTP API tests, and clean test data |
| `npm run test:all` | Run UI contracts and API integration tests |

The API runner rejects `TEST_DATABASE_URL` when it resolves to the same PostgreSQL target as `DATABASE_URL`. OpenRouter is replaced with a deterministic local SSE stub during automated tests, so the suite never spends API credits.

## Tested API flows

- Registration, login, current-user lookup, logout, and cookie attributes
- Invalid input and malformed JSON responses
- Cookie and Bearer authentication
- Project creation, listing, reading, updating, deletion, and ownership denial
- Knowledge upload validation, persistence, listing, and ownership denial
- Streaming chat, split SSE chunks, provider retry, attachment context, and message persistence
- Newest-message context selection, provider timeout, disconnect cancellation, and sanitized failures
- Authentication rate limits and bounded chat/file inputs
- Cascading deletion of project messages and files

## Repository structure

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for authentication, data, streaming, test, deployment, security, and scaling decisions.

```text
app/                 Pages, layouts, proxy, and API route handlers
components/          Product and chat UI components
lib/                 Authentication, Prisma, OpenRouter, and client helpers
prisma/              Schema and committed migrations
tests/               UI contracts and real API integration tests
public/              Static public assets
```

## Production deployment

1. Provision a production PostgreSQL database or Neon branch.
2. Configure all required environment variables in the hosting provider.
3. Run `npx prisma migrate deploy` against the production database.
4. Build and deploy the application.
5. Smoke-test registration, project creation, file upload, chat streaming, settings updates, and deletion on the live origin.

The project is prepared for a Vercel deployment, but no live URL is published yet.
