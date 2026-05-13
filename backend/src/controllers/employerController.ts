import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

import {
  listEmployersQuerySchema,
  updateEmployerSchema,
} from '../validators/employer';
import {
  listEmployers as svcListEmployers,
  getEmployerById,
  updateEmployer as svcUpdateEmployer,
  deleteEmployer as svcDeleteEmployer,
} from '../services/employerService';
import {
  ok, noContent,
  badRequest, unauthorized, forbidden, notFound,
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

// ── GET /employers ──────────────────────────────
export async function listEmployers(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit } = listEmployersQuerySchema.parse(req.query);
    const result = await svcListEmployers(companyId(req), page, limit);
    return ok(res, result);
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── GET /employers/:empId ───────────────────────
export async function getEmployer(req: Request, res: Response, next: NextFunction) {
  try {
    const emp = await getEmployerById(req.params.empId);
    if (!emp) return notFound(res, 'Employer not found');
    if (emp.companyId !== companyId(req)) return forbidden(res, 'Access denied');
    return ok(res, emp);
  } catch (err) {
    next(err);
  }
}

// ── PATCH /employers/:employerID ────────────────
export async function updateEmployer(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateEmployerSchema.parse(req.body);
    try {
      await svcUpdateEmployer(req.params.employerID, companyId(req), input);
      return ok(res, { message: 'Employer updated successfully' });
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND')      return notFound(res, 'Employer not found');
      if (code === 'FORBIDDEN')      return forbidden(res, 'Access denied');
      if (code === 'WRONG_PASSWORD') return unauthorized(res, 'Current password is incorrect');
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── DELETE /employers/:employerID ───────────────
export async function deleteEmployer(req: Request, res: Response, next: NextFunction) {
  try {
    try {
      await svcDeleteEmployer(req.params.employerID, companyId(req));
      return noContent(res);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, 'Employer not found');
      if (code === 'FORBIDDEN') return forbidden(res, 'Access denied');
      throw e;
    }
  } catch (err) {
    next(err);
  }
}
