import z from 'zod';

export default z
  .object({
    PORT: z.coerce.number().default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    DATABASE_URL: z.url(),
    RESEND_API_KEY: z.string().startsWith('re_').length(36),
    SENDER_EMAIL_ADDRESS: z.email().endsWith('@cartova.dev'),
    CLIENT_URL: z.url(),
    EXCHANGE_RATE_API_KEY: z.string(),
    OLLAMA_API_KEY: z.string().optional(),
    RUSTFS_ACCESS_KEY_ID: z.string(),
    RUSTFS_SECRET_ACCESS_KEY: z.string(),
    RUSTFS_ENDPOINT_URL: z.url(),
  })
  .parse(process.env);
