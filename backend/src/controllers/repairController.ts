import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

import {
  createRepairSchema,
  updateRepairSchema,
  finishRepairSchema,
  listRepairsQuerySchema,
} from '../validators/repair';
import {
  createRepair as svcCreateRepair,
  listRepairs as svcListRepairs,
  getRepairById,
  updateRepair as svcUpdateRepair,
  finishRepair as svcFinishRepair,
  deleteRepair as svcDeleteRepair,
} from '../services/repairService';
import {
  ok, created, noContent,
  badRequest, forbidden, notFound,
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

// ── POST /repair/:carID ─────────────────────────
export async function createRepair(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createRepairSchema.parse(req.body);
    try {
      const result = await svcCreateRepair(companyId(req), req.params.carID, input);
      return created(res, result);
    } catch (e) {
      if ((e as { code?: string }).code === 'CAR_NOT_FOUND') {
        return notFound(res, 'Car not found');
      }
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── GET /repair ─────────────────────────────────
export async function listRepairs(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit } = listRepairsQuerySchema.parse(req.query);
    const result = await svcListRepairs(companyId(req), page, limit);
    return ok(res, result);
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── GET /repair/:repairID ───────────────────────
export async function getRepair(req: Request, res: Response, next: NextFunction) {
  try {
    const found = await getRepairById(req.params.repairID);
    if (!found) return notFound(res, 'Repair not found');
    if (found.repair.companyId !== companyId(req)) return forbidden(res, 'Access denied');
    return ok(res, found);
  } catch (err) {
    next(err);
  }
}

// ── PATCH /repair/:repairID ─────────────────────
export async function updateRepair(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateRepairSchema.parse(req.body);
    try {
      const result = await svcUpdateRepair(req.params.repairID, companyId(req), input);
      return ok(res, result);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, 'Repair not found');
      if (code === 'FORBIDDEN') return forbidden(res, 'Access denied');
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── POST /repair/finished/:repairID ─────────────
export async function finishRepair(req: Request, res: Response, next: NextFunction) {
  try {
    const input = finishRepairSchema.parse(req.body);
    try {
      const repair = await svcFinishRepair(req.params.repairID, companyId(req), input);
      return ok(res, repair);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, 'Repair not found');
      if (code === 'FORBIDDEN') return forbidden(res, 'Access denied');
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── DELETE /repair/:repairID ────────────────────
export async function deleteRepair(req: Request, res: Response, next: NextFunction) {
  try {
    try {
      await svcDeleteRepair(req.params.repairID, companyId(req));
      return noContent(res);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, 'Repair not found');
      if (code === 'FORBIDDEN') return forbidden(res, 'Access denied');
      throw e;
    }
  } catch (err) {
    next(err);
  }
}
