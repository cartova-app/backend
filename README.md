# Cartova Backend

A backend API for Cartova, built with [Hono](https://hono.dev), [Drizzle ORM](https://orm.drizzle.team), and TypeScript. Includes AI-powered chatbot features via Ollama, file storage via RustFS (S3-compatible), transactional email via Resend, and live currency exchange rates.

## Tech Stack

| Layer                | Technology                                          |
| -------------------- | --------------------------------------------------- |
| Runtime              | Node.js 22                                          |
| Framework            | Hono                                                |
| ORM / Migrations     | Drizzle ORM + drizzle-kit                           |
| Database             | PostgreSQL                                          |
| Auth                 | better-auth                                         |
| AI / Chatbot         | AI SDK + Ollama (or any OpenAI-compatible endpoint) |
| File Storage         | RustFS (S3-compatible via AWS SDK)                  |
| Email                | Resend                                              |
| Linting / Formatting | Biome                                               |
| Testing              | Vitest                                              |

## Prerequisites

- **Node.js 22**
- **pnpm** (package manager)
- **PostgreSQL** database (local or hosted)
- **RustFS** (or any S3-compatible server) for file storage
- **Ollama** endpoint for chatbot features (defaults to `https://ollama.cartova.dev/api`)

## Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd backend
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy the example below into a `.env` file at the project root and fill in every value. The runtime schema in `src/env.ts` is the authoritative source for validation rules on each variable.

```env
# Server
PORT=3000
NODE_ENV=development

# Better Auth — keep secrets server-side and never commit production values
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=replace_with_at_least_32_random_characters
GOOGLE_CLIENT_ID=your_google_web_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/cartova?schema=public

# Resend — key must start with "re_" and be 36 characters long
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
# Must be a @cartova.dev address
SENDER_EMAIL_ADDRESS=noreply@cartova.dev

# Frontend base URL (used for CORS and email links)
CLIENT_URL=http://localhost:5173

# Currency exchange rates
EXCHANGE_RATE_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxx

# Ollama chatbot (defaults shown — override for a local Ollama instance)
OLLAMA_BASE_URL=http://localhost:11434/api
OLLAMA_CHAT_MODEL=qwen2.5:3b
# Optional: only needed if the Ollama endpoint is protected
# OLLAMA_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxx

# RustFS / S3-compatible storage
RUSTFS_ACCESS_KEY_ID=your_access_key
RUSTFS_SECRET_ACCESS_KEY=your_secret_key
RUSTFS_ENDPOINT_URL=http://localhost:9000
```

Generate `BETTER_AUTH_SECRET` once with `openssl rand -base64 32` and keep the same value across deployments so existing sessions remain valid.

### Social login setup

Better Auth handles Google login under the existing `/api/auth/*` route. Register these exact provider callback URLs:

| Provider | Development callback | Production callback |
| --- | --- | --- |
| Google | `http://localhost:3000/api/auth/callback/google` | `https://api.cartova.dev/api/auth/callback/google` |

For production, set `BETTER_AUTH_URL=https://api.cartova.dev` and `CLIENT_URL=https://cartova.dev`.

#### Google

1. Open the [Google Cloud Console](https://console.cloud.google.com/), create or select the Cartova project, and configure the Google Auth Platform branding, audience, support email, and developer contact details.
2. Add development test users while the app is in testing mode.
3. Create an OAuth client with application type **Web application**.
4. Add both Google callback URLs above under **Authorized redirect URIs**. They must match exactly, including scheme, path, and trailing slash.
5. Store the generated client ID and client secret as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the backend environment.

See the [Better Auth Google guide](https://better-auth.com/docs/authentication/google) and [Google OAuth documentation](https://developers.google.com/identity/protocols/oauth2/web-server).

#### Frontend contract

Start OAuth through the Better Auth client and use trusted Cartova frontend URLs for both outcomes:

```ts
await authClient.signIn.social({
  provider: 'google',
  callbackURL: '/dashboard',
  errorCallbackURL: '/login',
});
```
> **Tip:** Run `pnpm check-types` at any point to catch TypeScript errors without a full build.

### 4. Set up the database

Generate and apply the initial migrations:

```bash
pnpm db:generate
pnpm db:migrate
```

### 5. Seed the database (optional)

```bash
pnpm db:seed
```

### 6. Set up file storage

Start your local RustFS server (example):

```bash
sudo rustfs --console-enable /data/rustfs0
```

Once running, initialize the required public buckets:

```bash
pnpm create-buckets
```

## Running the App

**Development** (hot reload via `tsx watch`):

```bash
pnpm dev
```

**Production:**

```bash
pnpm build
pnpm start
```

The server starts on `http://localhost:3000` (or the port set in `.env`).

| Endpoint                          | Description                        |
| --------------------------------- | ---------------------------------- |
| `http://localhost:3000/`          | API root                           |
| `http://localhost:3000/docs`      | Interactive API reference (Scalar) |
| `http://localhost:3000/docs/json` | Raw OpenAPI JSON                   |

## Testing

Tests require a **separate** test database and a `.env.test` file so they never touch development data. See [`tests/README.md`](tests/README.md) for full details.

```bash
# Quick start: apply schema to the test DB and run all tests
pnpm test
```

## Available Scripts

| Script                | Description                                               |
| --------------------- | --------------------------------------------------------- |
| `pnpm dev`            | Start development server with hot reload                  |
| `pnpm build`          | Compile TypeScript to `dist/`                             |
| `pnpm start`          | Start the compiled production server                      |
| `pnpm check-types`    | Type-check without emitting files                         |
| `pnpm test`           | Run all tests (applies test schema first via `pretest`)   |
| `pnpm test:ui`        | Run tests with the Vitest browser UI                      |
| `pnpm test:coverage`  | Run tests and generate a coverage report                  |
| `pnpm lint`           | Lint with Biome                                           |
| `pnpm lint:fix`       | Lint and auto-fix with Biome                              |
| `pnpm format`         | Format code with Biome                                    |
| `pnpm db:generate`    | Generate Drizzle migration files                          |
| `pnpm db:migrate`     | Apply pending migrations                                  |
| `pnpm db:push`        | Push schema changes directly (skip migrations — dev only) |
| `pnpm db:studio`      | Open Drizzle Studio (visual DB browser)                   |
| `pnpm db:seed`        | Seed the database with initial data                       |
| `pnpm db:reset`       | Drop all data, regenerate migrations, migrate, and seed   |
| `pnpm create-buckets` | Initialize required S3/RustFS storage buckets             |
