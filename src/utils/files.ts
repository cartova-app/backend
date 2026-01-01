import z from 'zod';

export const FileSchema: z.ZodType<File> = z.any().openapi('File');
