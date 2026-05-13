import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { AuthUserPayload } from '../types/models';

/**
 * Extract JWT from cookie or x-authorization header and set req.user if valid.
 * Never throws or 401s — purely permissive. Downstream guards enforce auth.
 */
export function extractUser(req: Request, _res: Response, next: NextFunction): void {
  let token: string | undefined = req.cookies?.token;

  if (!token) {
    const header = req.headers['x-authorization'];
    if (typeof header === 'string') {
      token = header.replace(/^Bearer\s+/i, '').trim() || undefined;
    }
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUserPayload;
      if (decoded && typeof decoded === 'object' && decoded.id && decoded.companyId) {
        req.user = {
          id: decoded.id,
          role: decoded.role,
          companyId: decoded.companyId,
          type: decoded.type,
        };
      }
    } catch {
      // invalid or expired — leave req.user undefined
    }
  }

  next();
}
