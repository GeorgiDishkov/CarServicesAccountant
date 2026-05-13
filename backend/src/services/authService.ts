import bcrypt from 'bcrypt';
import { pool } from '../db';
import type { Company, Employer } from '../types/models';
import type { RegisterCompanyInput, RegisterEmployeeInput } from '../validators/auth';

const BCRYPT_ROUNDS = 12;

interface CompanyRow {
  id: string;
  username: string;
  email: string;
  password: string;
  role: string;
  created_at: string;
  updated_at: string;
}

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

function rowToCompany(r: CompanyRow): Company {
  return {
    id: r.id,
    username: r.username,
    email: r.email,
    password: r.password,
    role: r.role,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function rowToEmployer(r: EmployerRow): Employer {
  return {
    id: r.id,
    companyId: r.company_id,
    username: r.username,
    email: r.email,
    password: r.password,
    phoneNumber: r.phone_number,
    role: r.role,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function findCompanyByEmail(email: string): Promise<Company | null> {
  const { rows } = await pool.query<CompanyRow>(
    'SELECT * FROM companies WHERE email = $1 LIMIT 1',
    [email],
  );
  return rows[0] ? rowToCompany(rows[0]) : null;
}

export async function findCompanyById(id: string): Promise<Company | null> {
  const { rows } = await pool.query<CompanyRow>(
    'SELECT * FROM companies WHERE id = $1 LIMIT 1',
    [id],
  );
  return rows[0] ? rowToCompany(rows[0]) : null;
}

export async function findEmployerByEmail(email: string): Promise<Employer | null> {
  const { rows } = await pool.query<EmployerRow>(
    'SELECT * FROM employers WHERE email = $1 LIMIT 1',
    [email],
  );
  return rows[0] ? rowToEmployer(rows[0]) : null;
}

export async function findEmployerById(id: string): Promise<Employer | null> {
  const { rows } = await pool.query<EmployerRow>(
    'SELECT * FROM employers WHERE id = $1 LIMIT 1',
    [id],
  );
  return rows[0] ? rowToEmployer(rows[0]) : null;
}

export async function listEmployersForCompany(companyId: string): Promise<Omit<Employer, 'password'>[]> {
  const { rows } = await pool.query<EmployerRow>(
    'SELECT id, company_id, username, email, phone_number, role, created_at, updated_at FROM employers WHERE company_id = $1 ORDER BY created_at ASC',
    [companyId],
  );
  return rows.map((r) => {
    const e = rowToEmployer({ ...r, password: '' });
    const { password, ...rest } = e;
    return rest;
  });
}

export async function getCashboxIdForCompany(companyId: string): Promise<string | null> {
  const { rows } = await pool.query<{ id: string }>(
    'SELECT id FROM cash_boxes WHERE company_id = $1 LIMIT 1',
    [companyId],
  );
  return rows[0]?.id ?? null;
}

/**
 * Create a new company and its associated cashbox atomically.
 */
export async function createCompanyWithCashbox(input: RegisterCompanyInput): Promise<Company> {
  const existing = await findCompanyByEmail(input.email);
  if (existing) {
    const err = new Error('Email already registered') as Error & { code?: string };
    err.code = 'EMAIL_TAKEN';
    throw err;
  }

  const hashed = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: companyRows } = await client.query<CompanyRow>(
      `INSERT INTO companies (username, email, password, role)
       VALUES ($1, $2, $3, 'company')
       RETURNING *`,
      [input.username, input.email, hashed],
    );
    const company = rowToCompany(companyRows[0]);

    await client.query(
      `INSERT INTO cash_boxes (company_id, total_amount, total_for_month, additional_costs, employers_salary, profit, cost)
       VALUES ($1, 0, 0, 0, 0, 0, 0)`,
      [company.id],
    );

    await client.query('COMMIT');
    return company;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Create a new employee under an existing company.
 */
export async function createEmployer(input: RegisterEmployeeInput): Promise<Employer> {
  const company = await findCompanyById(input.companyID);
  if (!company) {
    const err = new Error('Company not found') as Error & { code?: string };
    err.code = 'COMPANY_NOT_FOUND';
    throw err;
  }

  const existing = await findEmployerByEmail(input.email);
  if (existing) {
    const err = new Error('Email already registered') as Error & { code?: string };
    err.code = 'EMAIL_TAKEN';
    throw err;
  }

  const hashed = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const { rows } = await pool.query<EmployerRow>(
    `INSERT INTO employers (company_id, username, email, password, phone_number, role)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [input.companyID, input.username, input.email, hashed, input.phoneNumber, input.role],
  );
  return rowToEmployer(rows[0]);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
