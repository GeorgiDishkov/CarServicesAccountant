import type { Request, Response, NextFunction } from 'express';
import { badRequest } from '../helpers/response';

export function requireCompany(req: Request, res: Response, next: NextFunction): void {
  const raw = req.headers['x-company-id'];

  if (raw === undefined) {
    badRequest(res, 'x-company-id header is required');
    return;
  }

  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string' || !value.trim()) {
    badRequest(res, 'x-company-id is invalid');
    return;
  }

  req.companyId = value.trim();
  next();
}
