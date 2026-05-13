import type { PoolClient } from 'pg';
import { pool } from '../db';
import type { Repair, Part } from '../types/models';
import type { CreateRepairInput, UpdateRepairInput, FinishRepairInput } from '../validators/repair';
import type { BatchRepairItem } from '../validators/repairs';

interface RepairRow {
  id: string;
  company_id: string;
  worker_id: string;
  car_id: string;
  service: string[];
  price_for_labor: number;
  note: string | null;
  end_date: string | null;
  create_date: string;
  finished: boolean;
  paid: boolean;
  company_hold_repairs: boolean;
  created_at: string;
  updated_at: string;
}

interface PartRow {
  id: string;
  company_id: string;
  repair_id: string;
  part_name: string;
  service_price: number;
  client_price: number;
}

function rowToRepair(r: RepairRow): Repair {
  return {
    id: r.id,
    companyId: r.company_id,
    workerId: r.worker_id,
    carId: r.car_id,
    service: r.service,
    priceForLabor: Number(r.price_for_labor),
    note: r.note ?? null,
    endDate: r.end_date ?? null,
    createDate: r.create_date,
    finished: r.finished,
    paid: r.paid,
    companyHoldRepairs: r.company_hold_repairs,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function rowToPart(r: PartRow): Part {
  return {
    id: r.id,
    companyId: r.company_id,
    repairId: r.repair_id,
    partName: r.part_name,
    servicePrice: Number(r.service_price),
    clientPrice: Number(r.client_price),
  };
}

async function insertPartsBatch(
  client: PoolClient,
  companyId: string,
  repairId: string,
  parts: { partName: string; servicePrice: number; clientPrice: number }[],
): Promise<Part[]> {
  if (parts.length === 0) return [];

  const placeholders: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const p of parts) {
    placeholders.push(`($${i++}, $${i++}, $${i++}, $${i++}, $${i++})`);
    values.push(companyId, repairId, p.partName, p.servicePrice, p.clientPrice);
  }

  const { rows } = await client.query<PartRow>(
    `INSERT INTO parts (company_id, repair_id, part_name, service_price, client_price)
     VALUES ${placeholders.join(', ')}
     RETURNING *`,
    values,
  );
  return rows.map(rowToPart);
}

// ─────────────────────────────────────────────
// CREATE (transactional with parts)
// ─────────────────────────────────────────────
export interface CreatedRepair {
  repair: Repair;
  parts: Part[];
}

export async function createRepair(
  companyId: string,
  carId: string,
  data: CreateRepairInput,
): Promise<CreatedRepair> {
  // Verify car belongs to company
  const carCheck = await pool.query<{ id: string }>(
    'SELECT id FROM cars WHERE id = $1 AND company_id = $2 LIMIT 1',
    [carId, companyId],
  );
  if (!carCheck.rows[0]) {
    const err = new Error('Car not found') as Error & { code?: string };
    err.code = 'CAR_NOT_FOUND';
    throw err;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: repairRows } = await client.query<RepairRow>(
      `INSERT INTO repairs
        (company_id, worker_id, car_id, service, price_for_labor, note, create_date, end_date, finished, paid, company_hold_repairs)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        companyId, data.worker, carId, data.service, data.priceForLabor,
        data.note ?? null, data.createDate, data.endDate ?? null,
        data.finished, data.paid, data.companyHoldRepairs,
      ],
    );
    const repair = rowToRepair(repairRows[0]);

    const parts = await insertPartsBatch(client, companyId, repair.id, data.parts);

    await client.query('COMMIT');
    return { repair, parts };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─────────────────────────────────────────────
// LIST (paginated, parts excluded for perf)
// ─────────────────────────────────────────────
export interface PaginatedRepairs {
  repairs: Repair[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function listRepairs(companyId: string, page: number, limit: number): Promise<PaginatedRepairs> {
  const offset = (page - 1) * limit;

  const { rows } = await pool.query<RepairRow & { total_count: string }>(
    `SELECT *, COUNT(*) OVER() AS total_count
     FROM repairs
     WHERE company_id = $1
     ORDER BY create_date DESC
     LIMIT $2 OFFSET $3`,
    [companyId, limit, offset],
  );

  const total = rows[0] ? Number(rows[0].total_count) : 0;
  const repairs = rows.map(({ total_count, ...r }) => rowToRepair(r));

  return { repairs, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ─────────────────────────────────────────────
// GET ONE (with parts)
// ─────────────────────────────────────────────
export interface RepairWithParts {
  repair: Repair;
  parts: Part[];
}

export async function getRepairById(repairId: string): Promise<RepairWithParts | null> {
  const { rows } = await pool.query<RepairRow>('SELECT * FROM repairs WHERE id = $1 LIMIT 1', [repairId]);
  if (!rows[0]) return null;
  const repair = rowToRepair(rows[0]);

  const partRows = await pool.query<PartRow>(
    'SELECT * FROM parts WHERE repair_id = $1 ORDER BY id ASC',
    [repairId],
  );
  return { repair, parts: partRows.rows.map(rowToPart) };
}

// ─────────────────────────────────────────────
// UPDATE (parts replacement atomic)
// ─────────────────────────────────────────────
const REPAIR_FIELD_MAP: Record<string, string> = {
  service: 'service',
  priceForLabor: 'price_for_labor',
  note: 'note',
  createDate: 'create_date',
  endDate: 'end_date',
  finished: 'finished',
  paid: 'paid',
};

export async function updateRepair(
  repairId: string,
  companyId: string,
  data: UpdateRepairInput,
): Promise<RepairWithParts> {
  const existing = await pool.query<RepairRow>('SELECT * FROM repairs WHERE id = $1 LIMIT 1', [repairId]);
  if (!existing.rows[0]) {
    const err = new Error('Repair not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.rows[0].company_id !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Build dynamic UPDATE (excluding `parts`, which is replaced separately)
    const cols: string[] = [];
    const values: unknown[] = [];
    let idx = 1;
    for (const [key, val] of Object.entries(data)) {
      if (key === 'parts') continue;
      const col = REPAIR_FIELD_MAP[key];
      if (!col) continue;
      cols.push(`${col} = $${idx++}`);
      values.push(val);
    }

    let repair: Repair;
    if (cols.length > 0) {
      cols.push('updated_at = NOW()');
      values.push(repairId);
      const { rows } = await client.query<RepairRow>(
        `UPDATE repairs SET ${cols.join(', ')} WHERE id = $${idx} RETURNING *`,
        values,
      );
      repair = rowToRepair(rows[0]);
    } else {
      repair = rowToRepair(existing.rows[0]);
    }

    // Parts replacement (only if `parts` key was provided, even empty array)
    let parts: Part[];
    if (data.parts !== undefined) {
      await client.query('DELETE FROM parts WHERE repair_id = $1', [repairId]);
      parts = await insertPartsBatch(client, companyId, repairId, data.parts);
    } else {
      const partRows = await client.query<PartRow>(
        'SELECT * FROM parts WHERE repair_id = $1 ORDER BY id ASC',
        [repairId],
      );
      parts = partRows.rows.map(rowToPart);
    }

    await client.query('COMMIT');
    return { repair, parts };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─────────────────────────────────────────────
// FINISH (mark completion)
// ─────────────────────────────────────────────
export async function finishRepair(
  repairId: string,
  companyId: string,
  data: FinishRepairInput,
): Promise<Repair> {
  const existing = await pool.query<RepairRow>('SELECT * FROM repairs WHERE id = $1 LIMIT 1', [repairId]);
  if (!existing.rows[0]) {
    const err = new Error('Repair not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.rows[0].company_id !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  const { rows } = await pool.query<RepairRow>(
    `UPDATE repairs SET finished = $1, paid = $2, end_date = $3, updated_at = NOW()
     WHERE id = $4 RETURNING *`,
    [data.finished, data.paid, data.endDate, repairId],
  );
  return rowToRepair(rows[0]);
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
export async function deleteRepair(repairId: string, companyId: string): Promise<void> {
  const existing = await pool.query<RepairRow>('SELECT * FROM repairs WHERE id = $1 LIMIT 1', [repairId]);
  if (!existing.rows[0]) {
    const err = new Error('Repair not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.rows[0].company_id !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  // Parts cascade via FK constraint
  await pool.query('DELETE FROM repairs WHERE id = $1', [repairId]);
}

// ─────────────────────────────────────────────
// BATCH UPDATE (transactional)
// ─────────────────────────────────────────────
export async function batchUpdateRepairs(
  companyId: string,
  items: BatchRepairItem[],
): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const item of items) {
      const existing = await client.query<RepairRow>(
        'SELECT id, company_id FROM repairs WHERE id = $1 LIMIT 1',
        [item.id],
      );
      if (!existing.rows[0]) {
        const err = new Error(`Repair ${item.id} not found`) as Error & { code?: string };
        err.code = 'NOT_FOUND';
        throw err;
      }
      if (existing.rows[0].company_id !== companyId) {
        const err = new Error(`Access denied for repair ${item.id}`) as Error & { code?: string };
        err.code = 'FORBIDDEN';
        throw err;
      }

      const cols: string[] = [];
      const values: unknown[] = [];
      let idx = 1;
      for (const [key, val] of Object.entries(item)) {
        if (key === 'id') continue;
        const col = REPAIR_FIELD_MAP[key];
        if (!col) continue;
        cols.push(`${col} = $${idx++}`);
        values.push(val);
      }
      if (cols.length === 0) continue;
      cols.push('updated_at = NOW()');
      values.push(item.id);

      await client.query(
        `UPDATE repairs SET ${cols.join(', ')} WHERE id = $${idx}`,
        values,
      );
    }

    await client.query('COMMIT');
    return items.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
