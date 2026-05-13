import { pool } from '../db';
import type { CashBox } from '../types/models';
import type { UpdateCashboxInput } from '../validators/cashbox';

interface CashBoxRow {
  id: string;
  company_id: string;
  total_amount: string | number;
  total_for_month: string | number;
  additional_costs: string | number;
  employers_salary: string | number;
  profit: string | number;
  cost: string | number;
  created_at: string;
  updated_at: string;
}

function rowToCashBox(r: CashBoxRow): CashBox {
  return {
    id: r.id,
    companyId: r.company_id,
    totalAmount:     Number(r.total_amount),
    totalForMonth:   Number(r.total_for_month),
    additionalCosts: Number(r.additional_costs),
    employersSalary: Number(r.employers_salary),
    profit:          Number(r.profit),
    cost:            Number(r.cost),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// ─────────────────────────────────────────────
// GET (by id)
// ─────────────────────────────────────────────
export async function getCashboxById(cashboxId: string): Promise<CashBox | null> {
  const { rows } = await pool.query<CashBoxRow>(
    'SELECT * FROM cash_boxes WHERE id = $1 LIMIT 1',
    [cashboxId],
  );
  return rows[0] ? rowToCashBox(rows[0]) : null;
}

// ─────────────────────────────────────────────
// UPDATE (partial)
// ─────────────────────────────────────────────
const FIELD_MAP: Record<string, string> = {
  totalAmount: 'total_amount',
  totalForMonth: 'total_for_month',
  additionalCosts: 'additional_costs',
  employersSalary: 'employers_salary',
  profit: 'profit',
  cost: 'cost',
};

export async function updateCashbox(
  cashboxId: string,
  companyId: string,
  data: UpdateCashboxInput,
): Promise<CashBox> {
  const existing = await getCashboxById(cashboxId);
  if (!existing) {
    const err = new Error('Cashbox not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.companyId !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  const cols: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  for (const [k, v] of Object.entries(data)) {
    const col = FIELD_MAP[k];
    if (!col) continue;
    cols.push(`${col} = $${idx++}`);
    values.push(v);
  }
  cols.push('updated_at = NOW()');
  values.push(cashboxId);

  const { rows } = await pool.query<CashBoxRow>(
    `UPDATE cash_boxes SET ${cols.join(', ')} WHERE id = $${idx} RETURNING *`,
    values,
  );
  return rowToCashBox(rows[0]);
}
