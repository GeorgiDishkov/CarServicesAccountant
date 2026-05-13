import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

import { createCarSchema, updateCarSchema, listCarsQuerySchema } from '../validators/car';
import {
  createCar as svcCreateCar,
  listCars as svcListCars,
  getCarById,
  searchCarsByMarkModel,
  updateCar as svcUpdateCar,
  deleteCar as svcDeleteCar,
} from '../services/carService';
import {
  ok, created, noContent,
  badRequest, forbidden, notFound, conflict,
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
  // requireCompany middleware guarantees this is set
  return req.companyId!;
}

// ── POST /car ───────────────────────────────────
export async function createCar(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createCarSchema.parse(req.body);
    try {
      const car = await svcCreateCar(companyId(req), input);
      return created(res, car);
    } catch (e) {
      if ((e as { code?: string }).code === 'PLATE_TAKEN') {
        return conflict(res, 'A car with this plate number already exists');
      }
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── GET /car ────────────────────────────────────
export async function listCars(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit } = listCarsQuerySchema.parse(req.query);
    const result = await svcListCars(companyId(req), page, limit);
    return ok(res, result);
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── GET /car/:carID ─────────────────────────────
export async function getCar(req: Request, res: Response, next: NextFunction) {
  try {
    const car = await getCarById(req.params.carID);
    if (!car) return notFound(res, 'Car not found');
    if (car.companyId !== companyId(req)) return forbidden(res, 'Access denied');
    return ok(res, car);
  } catch (err) {
    next(err);
  }
}

// ── GET /car/search/:mark/:model ────────────────
export async function searchCars(req: Request, res: Response, next: NextFunction) {
  try {
    const { mark, model } = req.params;
    const cars = await searchCarsByMarkModel(companyId(req), mark, model);
    return ok(res, cars);
  } catch (err) {
    next(err);
  }
}

// ── PATCH /car/:carID ───────────────────────────
export async function updateCar(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateCarSchema.parse(req.body);
    try {
      const car = await svcUpdateCar(req.params.carID, companyId(req), input);
      return ok(res, car);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND')   return notFound(res, 'Car not found');
      if (code === 'FORBIDDEN')   return forbidden(res, 'Access denied');
      if (code === 'PLATE_TAKEN') return conflict(res, 'Plate number already in use');
      throw e;
    }
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── DELETE /car/:carID ──────────────────────────
export async function deleteCar(req: Request, res: Response, next: NextFunction) {
  try {
    try {
      await svcDeleteCar(req.params.carID, companyId(req));
      return noContent(res);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'NOT_FOUND') return notFound(res, 'Car not found');
      if (code === 'FORBIDDEN') return forbidden(res, 'Access denied');
      throw e;
    }
  } catch (err) {
    next(err);
  }
}
