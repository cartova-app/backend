# Cartova Backend

A backend API for Cartova, built with Hono, Prisma, and TypeScript.

## Prerequisites

- Node.js 22
- pnpm
- PostgreSQL database (local or hosted)

## Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   Create a `.env` file in the root directory with the following variables:

   ```env
   PORT=3000
   NODE_ENV=development
   DATABASE_URL=postgresql://user:password@localhost:5432/dbname?schema=public
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   SENDER_EMAIL_ADDRESS=noreply@cartova.dev
   CLIENT_URL=http://localhost:5173
   RUSTFS_ACCESS_KEY_ID=your_access_key
   RUSTFS_SECRET_ACCESS_KEY=your_secret_key
   RUSTFS_ENDPOINT_URL=http://localhost:9000
   ```

   **Note:**

   - `PORT` and `NODE_ENV` are optional (defaults: 3000 and development)
   - `RESEND_API_KEY` must start with `re_` and be 36 characters long
   - `SENDER_EMAIL_ADDRESS` must end with `@cartova.dev`
   - `DATABASE_URL` and `CLIENT_URL` must be valid URLs

4. **Set up the database with Prisma**

   Generate Prisma Client and push the schema to your database:

   ```bash
   pnpm prisma generate
   pnpm prisma migrate dev
   ```

5. **Seed the database (optional)**

   ```bash
   pnpm prisma db seed
   ```

6. **Set up RustFS Storage**

   Start your local RustFS server in a separate terminal. For example:
   ```bash
   sudo rustfs --console-enable /data/rustfs0
   ```
   
   Once running, initialize the required public buckets:
   ```bash
   pnpm create-buckets
   ```

## Running the App

**Development mode:**

```bash
pnpm dev
```

**Production mode:**

```bash
pnpm build
pnpm start
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

API documentation is available at `http://localhost:3000/docs`.

## Available Scripts

- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm test` - Run tests
- `pnpm lint` - Run linter
- `pnpm format` - Format code
- `pnpm create-buckets` - Initialize public S3 storage buckets
