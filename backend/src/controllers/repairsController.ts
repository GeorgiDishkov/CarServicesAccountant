import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

import { batchUpdateRepairsSchema } from '../validators/repairs';
import { batchUpdateRepairs } from '../services/repairService';
import { ok, badRequest, forbidden, notFound } from '../helpers/response';

function handleZod(err: unknown, res: Response): boolean {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    badRequest(res, first?.message ?? 'Invalid request');
    return true;
  }
  return false;
}

// ── POST /repairs/updates ───────────────────────
export async function batchUpdate(req: Request, res: Response, next: NextFunction) {
  try {
    const input = batchUpdateRepairsSchema.parse(req.body);
    try {
      const updated = await batchUpdateRepairs(req.companyId!, input.repairs);
      return ok(res, { updated });
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, (e as Error).message);
      if (code === 'FORBIDDEN') return forbidden(res, (e as Error).message);
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}
