import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().default('postgres://postgres:postgres@localhost:5432/fraudshield'),
  JWT_SECRET: z.string().default('super-secret-fallback-key-change-me'),
  GEMINI_API_KEY: z.string().optional(),
});

export const env = envSchema.parse(process.env);
