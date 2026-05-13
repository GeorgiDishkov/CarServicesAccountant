// ── Domain Models ──────────────────────────────

export interface Company {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface Employer {
  id: string;
  companyId: string;
  username: string;
  email: string;
  phoneNumber: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface Car {
  id: string;
  companyId: string;
  owner: string;
  carNumber: string;
  phoneNumber: string;
  carModel: string;
  carMark: string;
  carVIN?: string;
  buildDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Part {
  id: string;
  companyId: string;
  repairId: string;
  partName: string;
  servicePrice: number;
  clientPrice: number;
}

export interface Repair {
  id: string;
  companyId: string;
  workerId: string;
  carId: string;
  service: string[];
  priceForLabor: number;
  note?: string;
  endDate?: string;
  createDate: string;
  finished: boolean;
  paid: boolean;
  companyHoldRepairs: boolean;
  parts?: Part[];
  createdAt: string;
  updatedAt: string;
}

export interface CashBox {
  id: string;
  companyId: string;
  totalAmount: number;
  totalForMonth: number;
  additionalCosts: number;
  employersSalary: number;
  profit: number;
  cost: number;
  createdAt: string;
  updatedAt: string;
}

// ── Auth Types ─────────────────────────────────

export interface AuthUser {
  id: string;
  username: string;
  email?: string;
  role: string;
  companyId: string;
}

export interface RawAuthResponse {
  _id?: string;
  id?: string;
  email: string;
  username: string;
  phoneNumber?: string;
  role: string;
  companyId?: string;
  cashBoxId?: string;
  employers?: Employer[];
  token?: string;
  company?: { id: string; username: string; email: string; role: string };
  // Protection endpoint returns these:
  type?: 'employer' | 'company';
  user?: AuthUser;
}

export interface AuthResponse {
  user: AuthUser;
  companyId: string;
  isCompany: boolean;
  cashBoxId?: string | null;
}

// ── Paginated Response ─────────────────────────

export interface PaginatedResponse<T> {
  data?: T[];
  repairs?: T[];
  employers?: T[];
  items?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}

// ── Request Payloads ───────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterCompanyPayload {
  email: string;
  username: string;
  password: string;
  rePassword: string;
}

export interface RegisterEmployerPayload {
  email: string;
  username: string;
  password: string;
  rePassword: string;
  phoneNumber: string;
  role: string;
  companyID: string;
}

export interface CreateCarPayload {
  owner: string;
  carNumber: string;
  phoneNumber: string;
  carModel: string;
  carMark: string;
  buildDate: string;
  carVIN?: string;
}

export interface UpdateCarPayload extends Partial<CreateCarPayload> {
  carID: string;
}

export interface CreateRepairPayload {
  service: string[];
  parts: Omit<Part, 'id' | 'companyId' | 'repairId'>[];
  priceForLabor: number;
  note?: string;
  createDate: string;
  endDate?: string;
  finished: boolean;
  paid: boolean;
  companyHoldRepairs: boolean;
  worker: string;
}

export interface UpdateRepairPayload extends Partial<CreateRepairPayload> {
  repairID: string;
}

export interface FinishRepairPayload {
  repairID: string;
  endDate: string;
  finished: boolean;
  paid: boolean;
}

export interface UpdateEmployerPayload {
  employerID: string;
  email?: string;
  username?: string;
  phoneNumber?: string;
  role?: string;
  oldPassword?: string;
  password?: string;
}

export interface UpdateCashBoxPayload {
  id: string;
  totalAmount?: number;
  totalForMonth?: number;
  additionalCosts?: number;
  employersSalary?: number;
  profit?: number;
  cost?: number;
}

export interface ListParams {
  page?: number;
  limit?: number;
}
