# Chatbot Platform Architecture

## 1. System overview

Chatbot Platform is a single Next.js application containing the browser UI, server-rendered pages, API routes, authentication boundary, and model-streaming gateway. PostgreSQL stores users, projects, knowledge files, and conversation history. OpenRouter is the only external inference service.

```text
┌──────────────────────── Browser ────────────────────────┐
│ Next.js pages and client components                    │
│                                                        │
│ AppShell · FeedbackProvider · useChatWorkspace         │
└───────────────────────┬────────────────────────────────┘
                        │ HTTPS / cookies / SSE
┌───────────────────────▼────────────────────────────────┐
│ Next.js 16 application                                │
│                                                       │
│ Proxy auth gate                                       │
│ Server Components                                     │
│ Route Handlers: auth · projects · files · chat        │
└───────────────┬──────────────────────────┬────────────┘
                │ Prisma                  │ streamed fetch
┌───────────────▼──────────────┐  ┌────────▼─────────────┐
│ PostgreSQL / Neon            │  │ OpenRouter           │
│                              │  │                      │
│ Users · Projects             │  │ Model inference      │
│ Messages · Files             │  │ SSE response stream  │
│ Rate-limit buckets           │  │                      │
└──────────────────────────────┘  └──────────────────────┘
```

## 2. Runtime boundaries

### Browser

Client components own interactive state only:

- `AppShell` controls responsive workspace navigation.
- `FeedbackProvider` exposes online status and transient notifications.
- `useChatWorkspace` loads project context, sends chat requests, consumes SSE, and preserves failed drafts.
- `client-api.ts` centralizes credentialed requests, expired-session redirects, and XHR upload progress.

The browser never receives the JWT signing secret, database connection string, password hash, or OpenRouter API key.

### Next.js server

The server owns:

- Protected route verification through `proxy.ts`
- Server-rendered project and user data
- Authentication route handlers
- Ownership checks for every project resource
- Prisma database access
- File-content validation and persistence
- OpenRouter request construction and stream translation
- Startup validation for required server configuration

### External services

- **PostgreSQL/Neon:** durable application state
- **OpenRouter:** streamed language-model inference
- **Vercel or another Node-compatible host:** intended application runtime

## 3. Application structure

```text
app/
├── (auth)/                 Login and registration routes
├── (dashboard)/            Protected workspace routes
├── api/auth/               Register, login, logout, current user
├── api/projects/           Project, message, file, and chat APIs
├── error.tsx               Global application recovery
├── not-found.tsx           Branded 404 state
└── layout.tsx              Metadata and global providers

components/
├── auth/                   Authentication UI
├── chat/                   Conversation UI
└── ...                     Shell, navigation, dialogs, feedback

lib/
├── auth.ts                 JWT signing and verification
├── client-api.ts           Protected browser requests and uploads
├── openrouter.ts           Provider request and SSE parsing
├── prisma.ts               PostgreSQL client lifecycle
└── useChatWorkspace.ts     Conversation state and streaming client

prisma/
├── schema.prisma           Data model
└── migrations/             Versioned production schema changes

tests/
├── *.contract.test.mjs     UI and source contracts
└── integration/            Real HTTP API integration harness
```

## 4. Authentication architecture

### Registration

1. Browser sends email and password to `POST /api/auth/register`.
2. Route validates the JSON payload and password length.
3. Password is hashed with bcrypt using 12 rounds.
4. User record is created in PostgreSQL.
5. Server signs a seven-day JWT containing only `userId`.
6. JWT is returned as a `token` cookie with `HttpOnly`, `SameSite=Lax`, root path, and `Secure` in production.

### Login

1. Browser sends credentials to `POST /api/auth/login`.
2. Route loads the user by email and compares the bcrypt hash.
3. Successful authentication issues the same secure cookie contract.
4. Password hashes are never returned to the client.

### Protected navigation

`proxy.ts` protects `/dashboard/*` and `/projects/*` before page rendering. Missing or invalid cookies redirect to `/login`; invalid cookies are cleared.

### Protected APIs

API handlers use `getUserFromRequest` and accept either:

- The HTTP-only `token` cookie used by the browser
- `Authorization: Bearer <token>` for API clients and tests

Authentication proves identity. Each project handler separately verifies `project.userId === authenticatedUserId` before reading or mutating project-owned data.

### Expired browser sessions

Protected client requests go through `apiFetch`. A `401` redirects to `/login?notice=session-expired`, where the login screen explains why the user returned.

## 5. Data model

```text
User 1 ──────── * Project 1 ──────── * Message
                         └─────────── * File
```

### User

- Unique email
- bcrypt password hash
- Creation timestamp

### Project

- Owning user ID
- Name
- Type: reusable `agent` or disposable `chat`
- System prompt
- Creation and update timestamps

### Message

- Owning project ID
- Role and content
- Creation timestamp

### File

- Owning project ID
- Original filename
- Text content stored directly in PostgreSQL
- Creation timestamp

### RateLimitBucket

- Hashed client or account key
- Fixed-window start and request count
- Expiration timestamp for bounded cleanup

Deleting a project cascades to its messages and files. User deletion is intentionally restricted until the user's projects are removed.

## 6. Project and knowledge flow

All project reads and writes follow the same boundary:

```text
Authenticate request
        ↓
Load project
        ↓
Verify project ownership
        ↓
Validate input
        ↓
Read or mutate PostgreSQL
```

Project names are limited to 80 characters. System prompts are limited to 4,000 characters.

Knowledge uploads:

1. Browser validates the 2 MB limit and reports XHR progress.
2. Server verifies authentication and ownership.
3. Server accepts non-empty `.txt`, `.md`, `.markdown`, `.csv`, or `.json` files up to 2 MB.
4. File text is stored in PostgreSQL.
5. File metadata is returned to the workspace.

The application stores text, not arbitrary binary uploads or external object-storage references. One chat request accepts at most five attached files and 100,000 characters of combined file context.

## 7. Chat streaming flow

```text
Browser composer
      │ POST message + selected file IDs
      ▼
Chat route authenticates and checks ownership
      │
      ├── Load newest 19 historical messages
      ├── Save and append the current user message
      ├── Load selected files owned by this project
      └── Add file text to the latest user context
      │
      ▼
OpenRouter streamed request
      │
      ├── System prompt
      ├── Conversation history
      └── Augmented current user message
      │
      ▼
Next.js emits normalized SSE content frames
      │
      ├── Browser renders incremental response
      └── Server saves completed assistant message
```

`lib/openrouter.ts` buffers incomplete SSE lines so JSON split across network chunks is not lost. Rate-limited provider requests retry twice with exponential backoff. Each provider attempt has a configurable deadline, and provider response bodies are never returned to the browser. If a stream fails after producing content, the partial assistant response is preserved.

The browser may stop generation with an `AbortController`. Client disconnects cancel the upstream OpenRouter request. Failed message text can be restored, and offline sending leaves the draft intact.

## 8. Failure and recovery model

- Persistent offline banner reflects browser network state.
- Network-dependent actions are disabled or return explicit recovery text while offline.
- High-value actions publish accessible success or failure notifications.
- Uploads show real percentage progress.
- Expired sessions return to login with a reason.
- Missing projects redirect to the dashboard; application and route errors use branded recovery screens.
- Database and provider errors are converted to bounded client responses rather than exposing raw credentials or Prisma errors.
- Required database, JWT, and provider configuration is validated when each Node.js server instance starts.

## 9. Test architecture

### Contract tests

`npm run test:ui` runs dependency-free Node tests covering UI structure, accessibility contracts, resilience states, and integration-runner safety requirements.

### API integration tests

`npm run test:api` performs a production-shaped test:

1. Load `TEST_DATABASE_URL`.
2. Refuse to run if it resolves to the same PostgreSQL target as `DATABASE_URL`.
3. Apply committed Prisma migrations.
4. Remove stale integration-only identities.
5. Build Next.js into isolated `.next-integration` output.
6. Start a production Next server on an available local port.
7. Start a deterministic local OpenRouter SSE stub.
8. Exercise real HTTP authentication, ownership, CRUD, uploads, chat streaming, retry, persistence, and cascades.
9. Stop both servers, delete test identities, verify zero residue, and remove the isolated build.

The suite does not contact OpenRouter or spend model credits.

## 10. Deployment architecture

Recommended production topology:

```text
GitHub repository
        │
        ▼
Vercel deployment ────── OpenRouter
        │
        ▼
Neon production branch
```

Required production configuration:

- `DATABASE_URL`
- `JWT_SECRET`
- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL`
- `OPENROUTER_TIMEOUT_MS` (optional; defaults to 45 seconds)
- `NEXT_PUBLIC_APP_URL`

`TEST_DATABASE_URL` is needed by integration jobs, not the live application runtime.

Production migrations run with:

```bash
npx prisma migrate deploy
```

## 11. Security boundaries

Current controls:

- bcrypt password hashing with 12 rounds
- HTTP-only, secure production cookies
- JWT payload limited to user identity
- Protected page proxy
- Per-resource ownership verification
- Server-side input and upload validation
- PostgreSQL-backed authentication and per-user chat rate limits
- Bounded authentication fields, chat messages, attachments, and injected file context
- Sanitized provider failures and upstream request deadlines
- Secrets loaded only from environment variables
- No real provider credentials in tests
- Test-database identity guard and deterministic cleanup

Intentional scope limits:

- No email verification
- No password reset
- No OAuth
- No admin panel
- No multi-tenant organization roles
- No WebSocket infrastructure
- No background job queue
- No binary file storage
- No offline message queue

The fixed-window rate limiter is shared through PostgreSQL, so enforcement remains consistent across multiple application instances. Larger public deployments should move high-volume counters to a dedicated low-latency store such as Redis.

## 12. Scalability notes

The current architecture is appropriate for a small single-region product or demonstration deployment. Growth pressure appears in predictable places:

1. **Database connections:** use Neon pooling and monitor serverless connection concurrency.
2. **Conversation history:** requests load the newest 19 historical messages plus the current message; long-term products should add summarization or token-aware context selection.
3. **Knowledge context:** file text is inserted into prompts; larger knowledge bases need chunking, search, and retrieval rather than full-text inclusion.
4. **Streaming duration:** provider streams occupy one request lifecycle; hosting timeouts and model latency must be monitored.
5. **File storage:** PostgreSQL text storage is simple and transactional, but object storage plus indexed retrieval becomes preferable at larger volume.
6. **Abuse control:** authentication and chat have baseline rate limits; add product quotas and model-cost limits before public scale.
7. **Observability:** add structured logs, error reporting, latency metrics, and provider-usage telemetry before production growth.

These are evolutionary boundaries, not requirements for the current deployment.
