/**
 * Cashbox endpoint tests. DB mocked at the pool level.
 */

import jwt from 'jsonwebtoken';

const queryMock = jest.fn();

jest.mock('../db', () => ({
  pool: { query: (...args: unknown[]) => queryMock(...args), connect: jest.fn(), on: jest.fn() },
  setCompanyContext: jest.fn(),
  healthCheck: jest.fn().mockResolvedValue(undefined),
}));

import request from 'supertest';
import { app } from '../server';

const JWT_SECRET = process.env.JWT_SECRET!;
const COMPANY_ID = 'company-1';

function authedRequest(method: 'get' | 'patch', path: string) {
  const token = jwt.sign(
    { id: 'co', role: 'company', companyId: COMPANY_ID, type: 'company' },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
  return request(app)[method](path)
    .set('Cookie', `token=${token}`)
    .set('x-company-id', COMPANY_ID);
}

function cashboxRow(overrides: Partial<{ id: string; company_id: string }> = {}) {
  return {
    id: overrides.id ?? 'cb-1',
    company_id: overrides.company_id ?? COMPANY_ID,
    total_amount: 1000,
    total_for_month: 500,
    additional_costs: 100,
    employers_salary: 300,
    profit: 200,
    cost: 800,
    created_at: 't',
    updated_at: 't',
  };
}

beforeEach(() => queryMock.mockReset());

// ─────────────────────────────────────────────
// GET /cashbox/:id
// ─────────────────────────────────────────────
describe('GET /cashbox/:id', () => {
  it('returns 200 with cashbox data (camelCase, numeric)', async () => {
    queryMock.mockResolvedValueOnce({ rows: [cashboxRow()] });

    const res = await authedRequest('get', '/cashbox/cb-1');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: 'cb-1',
      companyId: COMPANY_ID,
      totalAmount: 1000,
      totalForMonth: 500,
      additionalCosts: 100,
      employersSalary: 300,
      profit: 200,
      cost: 800,
    });
    // No snake_case leakage
    expect(res.body.data.total_amount).toBeUndefined();
  });

  it('returns 404 when not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('get', '/cashbox/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 when from a different company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [cashboxRow({ company_id: 'other' })] });
    const res = await authedRequest('get', '/cashbox/cb-1');
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// PATCH /cashbox/:id
// ─────────────────────────────────────────────
describe('PATCH /cashbox/:id', () => {
  it('partial update — only provided fields are written', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [cashboxRow()] }) // SELECT
      .mockResolvedValueOnce({                          // UPDATE RETURNING
        rows: [{ ...cashboxRow(), profit: 999 }],
      });

    const res = await authedRequest('patch', '/cashbox/cb-1').send({ profit: 999 });
    expect(res.status).toBe(200);
    expect(res.body.data.profit).toBe(999);

    const updateCall = queryMock.mock.calls[1];
    expect(updateCall[0]).toMatch(/SET profit = \$1/);
  });

  it('full update with multiple fields', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [cashboxRow()] })
      .mockResolvedValueOnce({
        rows: [{
          ...cashboxRow(),
          total_amount: 2000,
          additional_costs: 250,
          profit: 1500,
        }],
      });

    const res = await authedRequest('patch', '/cashbox/cb-1').send({
      totalAmount: 2000,
      additionalCosts: 250,
      profit: 1500,
    });
    expect(res.status).toBe(200);
    expect(res.body.data.totalAmount).toBe(2000);
    expect(res.body.data.additionalCosts).toBe(250);
    expect(res.body.data.profit).toBe(1500);
  });

  it('returns 400 on empty body', async () => {
    const res = await authedRequest('patch', '/cashbox/cb-1').send({});
    expect(res.status).toBe(400);
  });

  it('returns 404 when not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('patch', '/cashbox/missing').send({ profit: 1 });
    expect(res.status).toBe(404);
  });

  it('returns 403 when from a different company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [cashboxRow({ company_id: 'other' })] });
    const res = await authedRequest('patch', '/cashbox/cb-1').send({ profit: 1 });
    expect(res.status).toBe(403);
  });

  it('numeric values are stored as numbers (not strings)', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [cashboxRow()] })
      .mockResolvedValueOnce({
        rows: [{ ...cashboxRow(), cost: 42 }],
      });

    const res = await authedRequest('patch', '/cashbox/cb-1').send({ cost: 42 });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.cost).toBe('number');
    expect(res.body.data.cost).toBe(42);
  });
});
