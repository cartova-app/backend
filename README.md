<div align="center">
  <img src="https://raw.githubusercontent.com/cartova-app/cartova/main/logo2.png" alt="Cartova Logo" width="300"/>

  <h1>Cartova Backend</h1>
  <p><strong>The core backend API for the Cartova Ecosystem</strong></p>

  <p>
    <a href="https://cartova.dev">Website</a> •
    <a href="https://github.com/cartova-app/cartova/issues">Issues</a> •
    <a href="https://github.com/cartova-app/cartova/discussions">Community</a>
  </p>

  <p>
    <a href="https://github.com/cartova-app/backend/stargazers">
      <img src="https://img.shields.io/github/stars/cartova-app/backend?style=for-the-badge&color=FFB000" alt="Stars" />
    </a>
    <a href="https://github.com/cartova-app/backend/blob/main/LICENSE">
      <img src="https://img.shields.io/badge/License-ELv2-FFB000?style=for-the-badge" alt="License" />
    </a>
  </p>
</div>

---

> [!WARNING]
> 🚧 **Work in Progress:** Cartova is currently under heavy development. The APIs, architecture, and features are subject to change. It is **NOT** ready for production use yet. Please stay tuned for our first stable release!

## About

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
git clone https://github.com/cartova-app/backend.git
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

## License

Cartova is licensed under the **Elastic License 2.0 (ELv2)**. 

In short, you can run, modify, and host the software for your own ecommerce stores or clients. However, you **may not** offer the software to third parties as a managed service (SaaS), nor may you use it to offer a competing ecommerce builder, website builder, or software development platform. For the full legal terms, please read the [LICENSE](./LICENSE).
