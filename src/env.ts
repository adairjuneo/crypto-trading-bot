import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(3333),
  DATABASE_URL: z.url(),
  BINANCE_API_KEY: z.string(),
  BINANCE_API_SECRET: z.string(),
  BINANCE_API_URL: z.url(),
  SYMBOLS: z.string(),
  INTERVAL: z.string(),
});

const _env = envSchema.safeParse(process.env);

if (_env.success === false) {
  console.error(console.error('❌ Invalid environment variables.'), z.flattenError(_env.error));

  throw new Error('Invalid environment variables.');
}

export const env = _env.data;