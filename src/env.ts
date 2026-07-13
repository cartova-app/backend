import z from 'zod';

export default z
  .object({
    /**
     * Port the HTTP server listens on.
     */
    PORT: z.coerce.number().default(3000),

    /**
     * Runtime environment. Used to enable/disable environment-specific behavior.
     */
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    /**
     * Public URL used by Better Auth to build OAuth callback URLs.
     */
    BETTER_AUTH_URL: z.url(),

    /**
     * Stable secret used by Better Auth to sign and encrypt authentication data.
     */
    BETTER_AUTH_SECRET: z.string().min(32),

    /**
     * OAuth credentials for Google and Facebook login.
     */
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),

    /**
     * PostgreSQL connection string used by the app and migrations.
     */
    DATABASE_URL: z.url(),

    /**
     * Resend API key for sending transactional emails.
     */
    RESEND_API_KEY: z.string().startsWith('re_').length(36),

    /**
     * The “from” address used for outbound emails.
     */
    SENDER_EMAIL_ADDRESS: z.email().endsWith('@cartova.dev'),

    /**
     * Frontend base URL (e.g. for links in emails and CORS-related flows).
     */
    CLIENT_URL: z.url(),

    /**
     * API key used to fetch currency exchange rates.
     */
    EXCHANGE_RATE_API_KEY: z.string(),

    /**
     * Base URL of the Ollama-compatible API used by chatbot features.
     * Trailing slashes are stripped to keep URL joining predictable.
     */
    OLLAMA_BASE_URL: z
      .url()
      .default('https://ollama.cartova.dev/api')
      .transform((v) => v.replace(/\/$/, '')),

    /**
     * Default chat model name used when generating chatbot responses.
     */
    OLLAMA_CHAT_MODEL: z.string().min(1).default('qwen2.5:3b'),

    /**
     * Optional API key if your Ollama endpoint is protected.
     */
    OLLAMA_API_KEY: z.string().optional(),

    /**
     * RustFS (S3-compatible) credentials and endpoint for file storage.
     */
    RUSTFS_ACCESS_KEY_ID: z.string(),
    RUSTFS_SECRET_ACCESS_KEY: z.string(),
    RUSTFS_ENDPOINT_URL: z.url(),
  })
  .parse(process.env);
