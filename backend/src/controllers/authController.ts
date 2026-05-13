import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

import {
  registerCompanySchema,
  registerEmployeeSchema,
  loginSchema,
} from '../validators/auth';
import {
  createCompanyWithCashbox,
  createEmployer,
  findCompanyByEmail,
  findCompanyById,
  findEmployerByEmail,
  findEmployerById,
  getCashboxIdForCompany,
  listEmployersForCompany,
  verifyPassword,
} from '../services/authService';
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} from '../helpers/jwt';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  notFound,
  conflict,
} from '../helpers/response';

function handleZod(err: unknown, res: Response): boolean {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    badRequest(res, first?.message ?? 'Invalid request body');
    return true;
  }
  return false;
}

// ── POST /auth/register/company ─────────────────────────
export async function registerCompany(req: Request, res: Response, next: NextFunction) {
  try {
    const input = registerCompanySchema.parse(req.body);

    let company;
    try {
      company = await createCompanyWithCashbox(input);
    } catch (e) {
      if ((e as { code?: string }).code === 'EMAIL_TAKEN') {
        return conflict(res, 'Email already registered');
      }
      throw e;
    }

    const token = signAuthToken({
      id: company.id,
      role: 'company',
      companyId: company.id,
      type: 'company',
    });
    setAuthCookie(res, token);

    return created(res, {
      id: company.id,
      username: company.username,
      email: company.email,
      role: company.role,
      token,
    });
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── POST /auth/register (employee) ──────────────────────
export async function registerEmployee(req: Request, res: Response, next: NextFunction) {
  try {
    const input = registerEmployeeSchema.parse(req.body);

    let employer;
    try {
      employer = await createEmployer(input);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'COMPANY_NOT_FOUND') return notFound(res, 'Company not found');
      if (code === 'EMAIL_TAKEN')       return conflict(res, 'Email already registered');
      throw e;
    }

    const token = signAuthToken({
      id: employer.id,
      role: employer.role,
      companyId: employer.companyId,
      type: 'employer',
    });
    setAuthCookie(res, token);

    return created(res, {
      id: employer.id,
      username: employer.username,
      email: employer.email,
      phoneNumber: employer.phoneNumber,
      role: employer.role,
      companyId: employer.companyId,
      token,
    });
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── POST /auth/login (employee) ─────────────────────────
export async function loginEmployee(req: Request, res: Response, next: NextFunction) {
  try {
    const input = loginSchema.parse(req.body);

    const employer = await findEmployerByEmail(input.email);
    if (!employer) return notFound(res, 'Account not found');

    const valid = await verifyPassword(input.password, employer.password);
    if (!valid) return unauthorized(res, 'Invalid credentials');

    const company = await findCompanyById(employer.companyId);
    if (!company) return notFound(res, 'Company not found');

    const token = signAuthToken({
      id: employer.id,
      role: employer.role,
      companyId: employer.companyId,
      type: 'employer',
    });
    setAuthCookie(res, token);

    return ok(res, {
      employer: {
        id: employer.id,
        username: employer.username,
        email: employer.email,
        phoneNumber: employer.phoneNumber,
        role: employer.role,
        companyId: employer.companyId,
      },
      company: {
        id: company.id,
        username: company.username,
        email: company.email,
      },
      token,
    });
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── POST /auth/login/company ────────────────────────────
export async function loginCompany(req: Request, res: Response, next: NextFunction) {
  try {
    const input = loginSchema.parse(req.body);

    const company = await findCompanyByEmail(input.email);
    if (!company) return notFound(res, 'Account not found');

    const valid = await verifyPassword(input.password, company.password);
    if (!valid) return unauthorized(res, 'Invalid credentials');

    const employers = await listEmployersForCompany(company.id);
    const cashBoxId = await getCashboxIdForCompany(company.id);

    const token = signAuthToken({
      id: company.id,
      role: 'company',
      companyId: company.id,
      type: 'company',
    });
    setAuthCookie(res, token);

    return ok(res, {
      company: {
        id: company.id,
        username: company.username,
        email: company.email,
        role: company.role,
      },
      cashBoxId,
      employers,
      token,
    });
  } catch (err) {
    if (handleZod(err, res)) return;
    next(err);
  }
}

// ── POST /auth/logout ───────────────────────────────────
export async function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  return ok(res, { message: 'Signed out successfully' });
}

// ── GET /auth/protection ────────────────────────────────
export async function protection(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return unauthorized(res, 'Authentication required');

    if (req.user.type === 'employer') {
      const employer = await findEmployerById(req.user.id);
      if (!employer) return unauthorized(res, 'Account no longer exists');

      const token = signAuthToken({
        id: employer.id,
        role: employer.role,
        companyId: employer.companyId,
        type: 'employer',
      });
      setAuthCookie(res, token);

      return ok(res, {
        type: 'employer' as const,
        user: {
          id: employer.id,
          username: employer.username,
          email: employer.email,
          phoneNumber: employer.phoneNumber,
          role: employer.role,
          companyId: employer.companyId,
        },
        token,
      });
    }

    // company
    const company = await findCompanyById(req.user.id);
    if (!company) return unauthorized(res, 'Account no longer exists');

    const token = signAuthToken({
      id: company.id,
      role: 'company',
      companyId: company.id,
      type: 'company',
    });
    setAuthCookie(res, token);

    return ok(res, {
      type: 'company' as const,
      user: {
        id: company.id,
        username: company.username,
        email: company.email,
        role: company.role,
      },
      token,
    });
  } catch (err) {
    next(err);
  }
}
