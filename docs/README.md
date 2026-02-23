# Cartova Backend Documentation

> A comprehensive guide to the philosophy, architecture, and technical implementation of the Cartova Backend API.

## Overview

**Cartova** is a modern e-commerce platform backend built with a carefully curated stack of cutting-edge TypeScript technologies. This documentation provides deep insights into the architectural decisions, design philosophy, and technical implementation details that power the Cartova Backend.

## What is Cartova?

Cartova is a multi-tenant e-commerce platform that enables businesses to create and manage online stores. The backend API powers:

- **Authentication & Authorization** — Secure user management with organization-based access control
- **Store Management** — Multi-store support with customizable themes and configurations
- **Product Catalog** — Full product lifecycle management with categories and images
- **AI-Powered Assistance** — Integrated chatbot for intelligent user support
- **Email Communications** — Beautiful transactional emails for user engagement

## Documentation Structure

### Core Philosophy

- **[Architecture Overview](./architecture.md)** — High-level system design and patterns
- **[Philosophy & Design Principles](./philosophy.md)** — The "why" behind our technology choices

### Technology Stack

- **[Hono Framework](./stack/hono.md)** — Our lightning-fast web framework
- **[Drizzle ORM](./stack/drizzle.md)** — Type-safe database operations
- **[Better Auth](./stack/better-auth.md)** — Modern authentication & authorization
- **[Zod](./stack/zod.md)** — Runtime validation & schema definitions
- **[Biome](./stack/biome.md)** — Fast linting & formatting
- **[Vitest](./stack/vitest.md)** — Modern testing framework
- **[React Email + Resend](./stack/email.md)** — Beautiful transactional emails

### Implementation Details

- **[Project Structure](./implementation/project-structure.md)** — Codebase organization
- **[API Design](./implementation/api-design.md)** — RESTful conventions and patterns
- **[Database Schema](./implementation/database-schema.md)** — Data models and relationships
- **[Deployment Infrastructure](./implementation/deployment.md)** — VPS, Docker, and production setup

### Concepts (No Code)

- **[Data Flow](./concepts/data-flow.md)** — Request lifecycle and processing stages
- **[Scalability Patterns](./concepts/scalability.md)** — Growth strategies and capacity planning
- **[Multi-Tenancy Model](./concepts/multi-tenancy.md)** — Organization isolation and tenant management

## Quick Start

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.example .env

# Run database migrations
pnpm db:push

# Start development server
pnpm dev
```

## Tech Stack at a Glance

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Runtime** | Node.js 22 | JavaScript runtime |
| **Framework** | Hono | Ultra-fast web framework |
| **Database** | PostgreSQL | Relational data storage |
| **ORM** | Drizzle ORM | Type-safe database access |
| **Auth** | Better Auth | Authentication & organizations |
| **Validation** | Zod | Schema validation |
| **Email** | React Email + Resend | Transactional emails |
| **AI** | Vercel AI SDK + Ollama | Chatbot integration |
| **Testing** | Vitest | Unit & integration tests |
| **Linting** | Biome | Code quality enforcement |

## Philosophy in Brief

The Cartova backend is built on three core principles:

1. **Type Safety First** — End-to-end TypeScript with compile-time guarantees
2. **Performance by Default** — Lightweight tools optimized for speed
3. **Developer Experience** — Intuitive APIs and minimal configuration

---

*Navigate to [Philosophy](./philosophy.md) to understand the deeper motivations behind our technology choices.*
