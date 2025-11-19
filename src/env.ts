import z from 'zod';

export default z
  .object({
    PORT: z.coerce.number().default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    DATABASE_URL: z.url(),
    RESEND_API_KEY: z.string().startsWith('re_').length(36),
  })
  .parse(process.env);
