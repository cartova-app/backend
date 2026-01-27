import z from 'zod';

export const uploadBodySchema = z.object({
  file: z.file(),
});
