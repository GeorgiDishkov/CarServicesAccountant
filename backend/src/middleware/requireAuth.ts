import type { Request, Response, NextFunction } from 'express';
import { unauthorized } from '../helpers/response';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    unauthorized(res, 'Authentication required');
    return;
  }
  next();
}
