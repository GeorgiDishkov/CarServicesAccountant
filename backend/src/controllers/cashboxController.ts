import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

import { updateCashboxSchema } from '../validators/cashbox';
import {
  getCashboxById,
  updateCashbox as svcUpdateCashbox,
} from '../services/cashboxService';
import {
  ok, badRequest, forbidden, notFound,
} from '../helpers/response';

function handleZod(err: unknown, res: Response): boolean {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    badRequest(res, first?.message ?? 'Invalid request');
    return true;
  }
  return false;
}

function companyId(req: Request): string {
  return req.companyId!;
}

// ── GET /cashbox/:id ────────────────────────────
export async function getCashbox(req: Request, res: Response, next: NextFunction) {
  try {
    const cashbox = await getCashboxById(req.params.id);
    if (!cashbox) return notFound(res, 'Cashbox not found');
    if (cashbox.companyId !== companyId(req)) return forbidden(res, 'Access denied');
    return ok(res, cashbox);
  } catch (err) {
    next(err);
  }
}

// ── PATCH /cashbox/:id ──────────────────────────
export async function updateCashbox(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateCashboxSchema.parse(req.body);
    try {
      const updated = await svcUpdateCashbox(req.params.id, companyId(req), input);
      return ok(res, updated);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, 'Cashbox not found');
      if (code === 'FORBIDDEN') return forbidden(res, 'Access denied');
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}
