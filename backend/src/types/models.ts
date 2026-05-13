export interface Company {
  id: string;
  username: string;
  email: string;
  password: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface Employer {
  id: string;
  companyId: string;
  username: string;
  email: string;
  password: string;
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
  carVIN?: string | null;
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
  note?: string | null;
  endDate?: string | null;
  createDate: string;
  finished: boolean;
  paid: boolean;
  companyHoldRepairs: boolean;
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

export type AuthUserPayload = {
  id: string;
  role: string;
  companyId: string;
  type: 'employer' | 'company';
};
