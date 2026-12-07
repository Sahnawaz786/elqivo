import { config } from 'dotenv';
import { resolve } from 'node:path';
import { z } from 'zod';

// Load repo-root .env then server/.env overrides
config({ path: resolve(process.cwd(), '../.env') });
config({ path: resolve(process.cwd(), '.env') });

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(8).default('dev-only-change-me'),
  PORT: z.coerce.number().default(3001),
  PUBLIC_WEB_URL: z.string().url().default('http://localhost:3001'),
  R2_ENDPOINT: z.string().url(),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_PRIVATE_BUCKET: z.string().min(1),
  R2_PUBLIC_BUCKET: z.string().min(1),
  PUBLIC_PHOTO_BASE_URL: z.string().url(),
  PRESIGN_TTL_SECONDS: z.coerce.number().default(300),
  MAX_UPLOAD_BYTES: z.coerce.number().default(10_485_760),
});

export const env = schema.parse(process.env);
