import bcrypt from 'bcrypt';
import { pool } from '../db';
import type { Employer } from '../types/models';
import type { UpdateEmployerInput } from '../validators/employer';

const BCRYPT_ROUNDS = 12;

interface EmployerRow {
  id: string;
  company_id: string;
  username: string;
  email: string;
  password: string;
  phone_number: string;
  role: string;
  created_at: string;
  updated_at: string;
}

function rowToEmployerNoPassword(r: EmployerRow): Omit<Employer, 'password'> {
  return {
    id: r.id,
    companyId: r.company_id,
    username: r.username,
    email: r.email,
    phoneNumber: r.phone_number,
    role: r.role,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// ─────────────────────────────────────────────
// LIST (paginated, no passwords)
// ─────────────────────────────────────────────
export interface PaginatedEmployers {
  employers: Omit<Employer, 'password'>[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function listEmployers(
  companyId: string,
  page: number,
  limit: number,
): Promise<PaginatedEmployers> {
  const offset = (page - 1) * limit;

  const { rows } = await pool.query<EmployerRow & { total_count: string }>(
    `SELECT id, company_id, username, email, phone_number, role, created_at, updated_at, '' as password,
            COUNT(*) OVER() AS total_count
     FROM employers
     WHERE company_id = $1
     ORDER BY created_at ASC
     LIMIT $2 OFFSET $3`,
    [companyId, limit, offset],
  );

  const total = rows[0] ? Number(rows[0].total_count) : 0;
  const employers = rows.map(({ total_count, ...r }) => rowToEmployerNoPassword(r));

  return { employers, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ─────────────────────────────────────────────
// GET ONE (no password)
// ─────────────────────────────────────────────
export async function getEmployerById(empId: string): Promise<(Omit<Employer, 'password'>) | null> {
  const { rows } = await pool.query<EmployerRow>(
    `SELECT id, company_id, username, email, phone_number, role, created_at, updated_at, '' as password
     FROM employers WHERE id = $1 LIMIT 1`,
    [empId],
  );
  return rows[0] ? rowToEmployerNoPassword(rows[0]) : null;
}

// ─────────────────────────────────────────────
// UPDATE (profile and/or password)
// ─────────────────────────────────────────────
const PROFILE_FIELD_MAP: Record<string, string> = {
  email: 'email',
  username: 'username',
  phoneNumber: 'phone_number',
  role: 'role',
};

export async function updateEmployer(
  empId: string,
  companyId: string,
  data: UpdateEmployerInput,
): Promise<void> {
  // Fetch full employer (incl. password hash for verification)
  const { rows } = await pool.query<EmployerRow>(
    'SELECT * FROM employers WHERE id = $1 LIMIT 1',
    [empId],
  );
  const existing = rows[0];
  if (!existing) {
    const err = new Error('Employer not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (existing.company_id !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  const isPasswordChange = !!data.oldPassword;

  if (isPasswordChange) {
    const ok = await bcrypt.compare(data.oldPassword!, existing.password);
    if (!ok) {
      const err = new Error('Current password is incorrect') as Error & { code?: string };
      err.code = 'WRONG_PASSWORD';
      throw err;
    }
    const newHash = await bcrypt.hash(data.password!, BCRYPT_ROUNDS);
    await pool.query(
      'UPDATE employers SET password = $1, updated_at = NOW() WHERE id = $2',
      [newHash, empId],
    );
  }

  // Profile fields (run regardless — caller may update profile + password together)
  const profileEntries = Object.entries(data).filter(
    ([k]) => PROFILE_FIELD_MAP[k] !== undefined,
  );

  if (profileEntries.length > 0) {
    const cols: string[] = [];
    const values: unknown[] = [];
    let idx = 1;
    for (const [k, v] of profileEntries) {
      cols.push(`${PROFILE_FIELD_MAP[k]} = $${idx++}`);
      values.push(v);
    }
    cols.push('updated_at = NOW()');
    values.push(empId);

    await pool.query(
      `UPDATE employers SET ${cols.join(', ')} WHERE id = $${idx}`,
      values,
    );
  }
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
export async function deleteEmployer(empId: string, companyId: string): Promise<void> {
  const { rows } = await pool.query<{ id: string; company_id: string }>(
    'SELECT id, company_id FROM employers WHERE id = $1 LIMIT 1',
    [empId],
  );
  if (!rows[0]) {
    const err = new Error('Employer not found') as Error & { code?: string };
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (rows[0].company_id !== companyId) {
    const err = new Error('Access denied') as Error & { code?: string };
    err.code = 'FORBIDDEN';
    throw err;
  }

  await pool.query('DELETE FROM employers WHERE id = $1', [empId]);
}
