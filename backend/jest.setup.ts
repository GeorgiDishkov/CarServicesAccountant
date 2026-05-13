// Set env vars BEFORE any module imports `./src/config/env`.
// Without these the env validator will call process.exit(1).
process.env.PORT          = process.env.PORT          ?? '3005';
process.env.DATABASE_URL  = process.env.DATABASE_URL  ?? 'postgres://test:test@localhost:5432/test';
process.env.JWT_SECRET    = process.env.JWT_SECRET    ?? 'test-secret-key-not-for-production';
process.env.CORS_ORIGIN   = process.env.CORS_ORIGIN   ?? 'http://localhost:5173';
process.env.NODE_ENV      = process.env.NODE_ENV      ?? 'test';
