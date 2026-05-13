import { pool } from '../db';
import type { Car } from '../types/models';
import type { CreateCarInput, UpdateCarInput } from '../validators/car';

interface CarRow {
  id: string;
  company_id: string;
  owner: string;
  car_number: string;
  phone_number: string;
  car_model: string;
  car_mark: string;
  car_vin: string | null;
  build_date: string;
  created_at: string;
  updated_at: string;
}

function rowToCar(r: CarRow): Car {
  return {
    id: r.id,
    companyId: r.company_id,
    owner: r.owner,
    carNumber: r.car_number,
    phoneNumber: r.phone_number,
    carModel: r.car_model,
    carMark: r.car_mark,
    carVIN: r.car_vin ?? null,
    buildDate: r.build_date,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// ─────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────
export async function createCar(companyId: string, data: CreateCarInput): Promise<Car> {
  // Uniqueness: same car_number within the same company
  const dup = await pool.query<{ id: string }>(
    'SELECT id FROM cars WHERE car_number = $1 AND company_id = $2 LIMIT 1',
    [data.carNumber, companyId],
  );
  if (dup.rows[0]) {
    const err = new Error('A car with this plate number already exists') as Error & { code?: string };
    err.code = 'PLATE_TAKEN';
    throw err;
  }

  const { rows } = await pool.query<CarRow>(
    `INSERT INTO cars (company_id, owner, car_number, phone_number, car_model, car_mark, build_date, car_vin)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      companyId,
      data.owner,
      data.carNumber,
      data.phoneNumber,
      data.carModel,
      data.carMark,
      data.buildDate,
      data.carVIN ?? null,
    ],
  );
  return rowToCar(rows[0]);
}

// ─────────────────────────────────────────────
// LIST (paginated)
// ─────────────────────────────────────────────
export interface PaginatedCars {
  items: Car[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function listCars(companyId: string, page: number, limit: number): Promise<PaginatedCars> {
  const offset = (page - 1) * limit;

  const { rows } = await pool.query<CarRow & { total_count: string }>(
    `SELECT *, COUNT(*) OVER() AS total_count
     FROM cars
     WHERE company_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [companyId, limit, offset],
  );

  const total = rows[0] ? Number(rows[0].total_count) : 0;
  const items = rows.map(({ total_count, ...r }) => rowToCar(r));

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// ─────────────────────────────────────────────
// GET ONE
// ─────────────────────────────────────────────
export async function getCarById(carId: string): Promise<Car | null> {
  const { rows } = await pool.query<CarRow>('SELECT * FROM cars WHERE id = $1 LIMIT 1', [carId]);
  return rows[0] ? rowToCar(rows[0]) : null;
}

// ─────────────────────────────────────────────
// SEARCH BY MARK + MODEL
// ─────────────────────────────────────────────
export async function searchCarsByMarkModel(
  companyId: string,
  mark: string,
  model: string,
): Promise<Car[]> {
  const { rows } = await pool.query<CarRow>(
    `SELECT * FROM cars
     WHERE company_id = $1
       AND LOWER(car_mark)  = LOWER($2)
       AND LOWER(car_model) = LOWER($3)
     ORDER BY created_at DESC`,
    [companyId, mark, model],
  );
  return rows.map(rowToCar);
}

// ─────────────────────────────────────────────
// UPDATE (partial)
// ─────────────────────────────────────────────
export async function updateCar(
  carId: string,
  companyId: string,
  data: UpdateCarInput,
): Promise<Car> {
  const existing = await getCarById(carId);
  if (!existing) {
    const err = new Error('Car not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.companyId !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  if (data.carNumber !== undefined && data.carNumber !== existing.carNumber) {
    const dup = await pool.query<{ id: string }>(
      'SELECT id FROM cars WHERE car_number = $1 AND company_id = $2 AND id <> $3 LIMIT 1',
      [data.carNumber, companyId, carId],
    );
    if (dup.rows[0]) {
      const err = new Error('Plate number already in use') as Error & { code?: string };
      err.code = 'PLATE_TAKEN';
      throw err;
    }
  }

  const fieldMap: Record<keyof UpdateCarInput, string> = {
    owner: 'owner',
    carNumber: 'car_number',
    phoneNumber: 'phone_number',
    carModel: 'car_model',
    carMark: 'car_mark',
    buildDate: 'build_date',
    carVIN: 'car_vin',
  };

  const cols: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  for (const [key, val] of Object.entries(data) as [keyof UpdateCarInput, unknown][]) {
    cols.push(`${fieldMap[key]} = $${idx++}`);
    values.push(val);
  }
  cols.push('updated_at = NOW()');
  values.push(carId);

  const { rows } = await pool.query<CarRow>(
    `UPDATE cars SET ${cols.join(', ')} WHERE id = $${idx} RETURNING *`,
    values,
  );
  return rowToCar(rows[0]);
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
export async function deleteCar(carId: string, companyId: string): Promise<void> {
  const existing = await getCarById(carId);
  if (!existing) {
    const err = new Error('Car not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.companyId !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  await pool.query('DELETE FROM cars WHERE id = $1', [carId]);
}
