import dotenv from 'dotenv';
dotenv.config();

const REQUIRED = ['PORT', 'DATABASE_URL', 'JWT_SECRET', 'CORS_ORIGIN', 'NODE_ENV'] as const;

for (const key of REQUIRED) {
  if (!process.env[key]) {
    // eslint-disable-next-line no-console
    console.error(`[env] Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

export const env = {
  PORT: Number(process.env.PORT),
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  CORS_ORIGIN: process.env.CORS_ORIGIN!,
  NODE_ENV: process.env.NODE_ENV!,
  IS_PROD: process.env.NODE_ENV === 'production',
} as const;
