/**
 * Repair endpoint integration tests. DB mocked at the pool level.
 * Auth bypassed via valid JWT cookie + x-company-id header.
 */

import jwt from 'jsonwebtoken';

const queryMock = jest.fn();
const connectMock = jest.fn();
const clientQueryMock = jest.fn();
const clientReleaseMock = jest.fn();

jest.mock('../db', () => ({
  pool: {
    query: (...args: unknown[]) => queryMock(...args),
    connect: () => connectMock(),
    on: jest.fn(),
  },
  setCompanyContext: jest.fn(),
  healthCheck: jest.fn().mockResolvedValue(undefined),
}));

import request from 'supertest';
import { app } from '../server';

const JWT_SECRET = process.env.JWT_SECRET!;
const COMPANY_ID = 'company-1';

function authedRequest(method: 'get' | 'post' | 'patch' | 'delete', path: string) {
  const token = jwt.sign(
    { id: 'e1', role: 'employee', companyId: COMPANY_ID, type: 'employer' },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
  return request(app)[method](path)
    .set('Cookie', `token=${token}`)
    .set('x-company-id', COMPANY_ID);
}

function repairRow(overrides: Partial<{ id: string; company_id: string; finished: boolean; paid: boolean }> = {}) {
  return {
    id: overrides.id ?? 'r1',
    company_id: overrides.company_id ?? COMPANY_ID,
    worker_id: 'employee-bob',
    car_id: 'car-1',
    service: ['oil change'],
    price_for_labor: 50,
    note: null,
    end_date: null,
    create_date: '2026-05-01',
    finished: overrides.finished ?? false,
    paid: overrides.paid ?? false,
    company_hold_repairs: false,
    created_at: 't',
    updated_at: 't',
  };
}

beforeEach(() => {
  queryMock.mockReset();
  connectMock.mockReset();
  clientQueryMock.mockReset();
  clientReleaseMock.mockReset();
  connectMock.mockResolvedValue({ query: clientQueryMock, release: clientReleaseMock });
});

// ─────────────────────────────────────────────
// POST /repair/:carID
// ─────────────────────────────────────────────
describe('POST /repair/:carID', () => {
  const validBody = {
    service: ['oil change'],
    parts: [],
    priceForLabor: 50,
    createDate: '2026-05-01',
    finished: false,
    paid: false,
    companyHoldRepairs: false,
    worker: 'employee-bob',
  };

  it('returns 201 with repair + empty parts on valid input', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 'car-1' }] }); // car check
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [repairRow()] }) // INSERT repair
      .mockResolvedValueOnce({}); // COMMIT

    const res = await authedRequest('post', '/repair/car-1').send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.data.repair.id).toBe('r1');
    expect(res.body.data.repair.companyId).toBe(COMPANY_ID);
    expect(res.body.data.parts).toEqual([]);
  });

  it('returns 201 with parts when parts are provided', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 'car-1' }] }); // car check
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [repairRow()] }) // INSERT repair
      .mockResolvedValueOnce({
        rows: [{
          id: 'p1', company_id: COMPANY_ID, repair_id: 'r1',
          part_name: 'Oil filter', service_price: 10, client_price: 15,
        }],
      }) // INSERT parts
      .mockResolvedValueOnce({}); // COMMIT

    const res = await authedRequest('post', '/repair/car-1').send({
      ...validBody,
      parts: [{ partName: 'Oil filter', servicePrice: 10, clientPrice: 15 }],
    });

    expect(res.status).toBe(201);
    expect(res.body.data.parts).toHaveLength(1);
    expect(res.body.data.parts[0]).toMatchObject({
      partName: 'Oil filter', servicePrice: 10, clientPrice: 15,
    });
  });

  it('returns 404 when carID is not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('post', '/repair/missing').send(validBody);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Car not found');
  });

  it('returns 404 when car belongs to a different company (existence not leaked)', async () => {
    // svc query: WHERE id=$1 AND company_id=$2 — scoped, returns empty for other companies
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('post', '/repair/car-of-other-co').send(validBody);
    expect(res.status).toBe(404);
  });

  it('rolls back if part insert fails (transaction atomicity)', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 'car-1' }] });
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [repairRow()] }) // INSERT repair
      .mockRejectedValueOnce(new Error('parts insert failed')); // INSERT parts fails

    const res = await authedRequest('post', '/repair/car-1').send({
      ...validBody,
      parts: [{ partName: 'X', servicePrice: 1, clientPrice: 1 }],
    });

    expect(res.status).toBe(500);
    // ROLLBACK must have been called
    const rollbackCalled = clientQueryMock.mock.calls.some(
      (call) => typeof call[0] === 'string' && call[0].includes('ROLLBACK'),
    );
    expect(rollbackCalled).toBe(true);
  });
});

// ─────────────────────────────────────────────
// GET /repair (list)
// ─────────────────────────────────────────────
describe('GET /repair', () => {
  it('returns paginated repairs', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [
        { ...repairRow({ id: 'r1' }), total_count: '2' },
        { ...repairRow({ id: 'r2' }), total_count: '2' },
      ],
    });

    const res = await authedRequest('get', '/repair');
    expect(res.status).toBe(200);
    expect(res.body.data.repairs).toHaveLength(2);
    expect(res.body.data.total).toBe(2);
    expect(res.body.data.totalPages).toBe(1);
  });

  it('returns empty list (not 404) when no repairs', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('get', '/repair');
    expect(res.status).toBe(200);
    expect(res.body.data.repairs).toEqual([]);
    expect(res.body.data.total).toBe(0);
  });
});

// ─────────────────────────────────────────────
// GET /repair/:repairID
// ─────────────────────────────────────────────
describe('GET /repair/:repairID', () => {
  it('returns 200 with repair + parts (empty array if no parts)', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [repairRow()] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await authedRequest('get', '/repair/r1');
    expect(res.status).toBe(200);
    expect(res.body.data.repair.id).toBe('r1');
    expect(res.body.data.parts).toEqual([]);
  });

  it('returns 404 if repair does not exist', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('get', '/repair/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 if repair belongs to another company', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [repairRow({ company_id: 'other' })] })
      .mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('get', '/repair/r1');
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// PATCH /repair/:repairID
// ─────────────────────────────────────────────
describe('PATCH /repair/:repairID', () => {
  it('updates non-parts fields, leaves parts unchanged', async () => {
    queryMock.mockResolvedValueOnce({ rows: [repairRow()] }); // existing check
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ ...repairRow(), note: 'updated note' }] }) // UPDATE
      .mockResolvedValueOnce({ rows: [] }) // SELECT parts (no parts key in body)
      .mockResolvedValueOnce({}); // COMMIT

    const res = await authedRequest('patch', '/repair/r1').send({ note: 'updated note' });
    expect(res.status).toBe(200);
    expect(res.body.data.repair.note).toBe('updated note');
  });

  it('replaces parts when parts key is provided', async () => {
    queryMock.mockResolvedValueOnce({ rows: [repairRow()] }); // existing check
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      // No non-parts fields — repair query is skipped, we use existing row
      .mockResolvedValueOnce({}) // DELETE parts
      .mockResolvedValueOnce({
        rows: [{ id: 'p2', company_id: COMPANY_ID, repair_id: 'r1', part_name: 'New', service_price: 5, client_price: 10 }],
      }) // INSERT new parts
      .mockResolvedValueOnce({}); // COMMIT

    const res = await authedRequest('patch', '/repair/r1').send({
      parts: [{ partName: 'New', servicePrice: 5, clientPrice: 10 }],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.parts).toHaveLength(1);
    expect(res.body.data.parts[0].partName).toBe('New');
  });

  it('deletes all parts when empty array is provided', async () => {
    queryMock.mockResolvedValueOnce({ rows: [repairRow()] });
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({}) // DELETE parts
      .mockResolvedValueOnce({}); // COMMIT

    const res = await authedRequest('patch', '/repair/r1').send({ parts: [] });
    expect(res.status).toBe(200);
    expect(res.body.data.parts).toEqual([]);

    const deleteCall = clientQueryMock.mock.calls.find(
      (call) => typeof call[0] === 'string' && call[0].includes('DELETE FROM parts'),
    );
    expect(deleteCall).toBeDefined();
  });

  it('returns 400 on empty body', async () => {
    const res = await authedRequest('patch', '/repair/r1').send({});
    expect(res.status).toBe(400);
  });

  it('returns 404 if repair does not exist', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('patch', '/repair/missing').send({ note: 'x' });
    expect(res.status).toBe(404);
  });

  it('returns 403 if repair belongs to another company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [repairRow({ company_id: 'other' })] });
    const res = await authedRequest('patch', '/repair/r1').send({ note: 'x' });
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// POST /repair/finished/:repairID
// ─────────────────────────────────────────────
describe('POST /repair/finished/:repairID', () => {
  it('marks finished + paid with endDate', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [repairRow()] }) // existence/ownership
      .mockResolvedValueOnce({
        rows: [{ ...repairRow(), finished: true, paid: true, end_date: '2026-05-13' }],
      }); // UPDATE

    const res = await authedRequest('post', '/repair/finished/r1').send({
      finished: true, paid: true, endDate: '2026-05-13',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.finished).toBe(true);
    expect(res.body.data.paid).toBe(true);
    expect(res.body.data.endDate).toBe('2026-05-13');
  });

  it('returns 400 on missing required field', async () => {
    const res = await authedRequest('post', '/repair/finished/r1').send({
      finished: true, paid: true, // missing endDate
    });
    expect(res.status).toBe(400);
  });

  it('returns 404 if repair not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('post', '/repair/finished/missing').send({
      finished: true, paid: true, endDate: '2026-05-13',
    });
    expect(res.status).toBe(404);
  });

  it('returns 403 if repair belongs to another company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [repairRow({ company_id: 'other' })] });
    const res = await authedRequest('post', '/repair/finished/r1').send({
      finished: true, paid: true, endDate: '2026-05-13',
    });
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// DELETE /repair/:repairID
// ─────────────────────────────────────────────
describe('DELETE /repair/:repairID', () => {
  it('returns 204 on successful delete', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [repairRow()] }) // existence
      .mockResolvedValueOnce({}); // DELETE

    const res = await authedRequest('delete', '/repair/r1');
    expect(res.status).toBe(204);
  });

  it('returns 404 if repair does not exist', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('delete', '/repair/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 if repair belongs to another company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [repairRow({ company_id: 'other' })] });
    const res = await authedRequest('delete', '/repair/r1');
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// POST /repairs/updates (batch)
// ─────────────────────────────────────────────
describe('POST /repairs/updates', () => {
  it('returns 200 with { updated: N } on success', async () => {
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 'r1', company_id: COMPANY_ID }] }) // existence r1
      .mockResolvedValueOnce({}) // UPDATE r1
      .mockResolvedValueOnce({ rows: [{ id: 'r2', company_id: COMPANY_ID }] }) // existence r2
      .mockResolvedValueOnce({}) // UPDATE r2
      .mockResolvedValueOnce({}); // COMMIT

    const res = await authedRequest('post', '/repairs/updates').send({
      repairs: [
        { id: 'r1', paid: true },
        { id: 'r2', paid: true },
      ],
    });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ updated: 2 });
  });

  it('rolls back all updates if one repair is not found', async () => {
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 'r1', company_id: COMPANY_ID }] })
      .mockResolvedValueOnce({}) // UPDATE r1
      .mockResolvedValueOnce({ rows: [] }); // r2 not found

    const res = await authedRequest('post', '/repairs/updates').send({
      repairs: [
        { id: 'r1', paid: true },
        { id: 'missing', paid: true },
      ],
    });

    expect(res.status).toBe(404);
    const rollback = clientQueryMock.mock.calls.some(
      (call) => typeof call[0] === 'string' && call[0].includes('ROLLBACK'),
    );
    expect(rollback).toBe(true);
  });

  it('rolls back if a repair belongs to another company', async () => {
    clientQueryMock
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 'r1', company_id: 'other' }] }); // wrong company

    const res = await authedRequest('post', '/repairs/updates').send({
      repairs: [{ id: 'r1', paid: true }],
    });
    expect(res.status).toBe(403);
  });

  it('returns 400 when repairs array is empty', async () => {
    const res = await authedRequest('post', '/repairs/updates').send({ repairs: [] });
    expect(res.status).toBe(400);
  });

  it('returns 400 when repairs key is missing', async () => {
    const res = await authedRequest('post', '/repairs/updates').send({});
    expect(res.status).toBe(400);
  });

  it('returns 400 when an item only has id (no update fields)', async () => {
    const res = await authedRequest('post', '/repairs/updates').send({
      repairs: [{ id: 'r1' }],
    });
    expect(res.status).toBe(400);
  });
});
