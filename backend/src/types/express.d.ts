import type { AuthUserPayload } from './models';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      companyId?: string;
    }
  }
}

export {};
