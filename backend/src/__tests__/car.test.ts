/**
 * Car endpoint integration tests. DB mocked at the pool level.
 * Auth is bypassed by setting a valid JWT cookie on each request.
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

function carRow(overrides: Partial<{ id: string; company_id: string; car_number: string }> = {}) {
  return {
    id:            overrides.id          ?? 'car-1',
    company_id:    overrides.company_id  ?? COMPANY_ID,
    owner:         'John Doe',
    car_number:    overrides.car_number  ?? 'CB1234AB',
    phone_number:  '0888123456',
    car_model:     '320i',
    car_mark:      'BMW',
    car_vin:       null,
    build_date:    '2020-01-01',
    created_at:    't',
    updated_at:    't',
  };
}

beforeEach(() => queryMock.mockReset());

// ─────────────────────────────────────────────
// Auth + middleware guards
// ─────────────────────────────────────────────
describe('car routes — middleware', () => {
  it('returns 401 when no auth token is present', async () => {
    const res = await request(app).get('/car').set('x-company-id', COMPANY_ID);
    expect(res.status).toBe(401);
  });

  it('returns 400 when x-company-id header is missing', async () => {
    const token = jwt.sign(
      { id: 'e1', role: 'employee', companyId: COMPANY_ID, type: 'employer' },
      JWT_SECRET,
      { expiresIn: '1h' },
    );
    const res = await request(app).get('/car').set('Cookie', `token=${token}`);
    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────
// POST /car
// ─────────────────────────────────────────────
describe('POST /car', () => {
  const validBody = {
    owner: 'John Doe',
    carNumber: 'CB1234AB',
    phoneNumber: '0888123456',
    carModel: '320i',
    carMark: 'BMW',
    buildDate: '2020-01-01',
  };

  it('returns 201 with camelCase car body on valid input', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [] }) // uniqueness check → none
      .mockResolvedValueOnce({ rows: [carRow()] }); // INSERT RETURNING

    const res = await authedRequest('post', '/car').send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      id: 'car-1',
      companyId: COMPANY_ID,
      owner: 'John Doe',
      carNumber: 'CB1234AB',
      phoneNumber: '0888123456',
      carModel: '320i',
      carMark: 'BMW',
      buildDate: '2020-01-01',
    });
    // No snake_case leakage
    expect(res.body.data.car_number).toBeUndefined();
    expect(res.body.data.company_id).toBeUndefined();
  });

  it('returns 400 when carMark is missing', async () => {
    const { carMark, ...incomplete } = validBody;
    const res = await authedRequest('post', '/car').send(incomplete);
    expect(res.status).toBe(400);
  });

  it('returns 409 on duplicate carNumber for the same company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 'existing-car' }] });

    const res = await authedRequest('post', '/car').send(validBody);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('A car with this plate number already exists');
  });

  it('allows same carNumber for a different company', async () => {
    // Uniqueness query is scoped to the company; it returns empty for this company.
    queryMock
      .mockResolvedValueOnce({ rows: [] }) // scoped uniqueness check → empty
      .mockResolvedValueOnce({ rows: [carRow()] });

    const res = await authedRequest('post', '/car').send(validBody);

    expect(res.status).toBe(201);
    // Confirm the uniqueness query was scoped by company id
    expect(queryMock.mock.calls[0][1]).toEqual(['CB1234AB', COMPANY_ID]);
  });
});

// ─────────────────────────────────────────────
// GET /car (paginated list)
// ─────────────────────────────────────────────
describe('GET /car', () => {
  it('returns paginated shape with default page=1 limit=20', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [
        { ...carRow({ id: 'c1', car_number: 'A' }), total_count: '2' },
        { ...carRow({ id: 'c2', car_number: 'B' }), total_count: '2' },
      ],
    });

    const res = await authedRequest('get', '/car');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      items: expect.any(Array),
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
    expect(res.body.data.items).toHaveLength(2);
    // No total_count leakage in items
    expect(res.body.data.items[0].total_count).toBeUndefined();
  });

  it('respects page=2 limit=1 — totalPages calculated correctly', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [{ ...carRow({ id: 'c2' }), total_count: '3' }],
    });

    const res = await authedRequest('get', '/car?page=2&limit=1');

    expect(res.status).toBe(200);
    expect(res.body.data.page).toBe(2);
    expect(res.body.data.limit).toBe(1);
    expect(res.body.data.total).toBe(3);
    expect(res.body.data.totalPages).toBe(3);
    expect(res.body.data.items).toHaveLength(1);
  });

  it('returns empty paginated result (not 404) when no cars', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await authedRequest('get', '/car');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });
  });

  it('returns 400 on non-numeric page query', async () => {
    const res = await authedRequest('get', '/car?page=abc');
    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────
// GET /car/:carID
// ─────────────────────────────────────────────
describe('GET /car/:carID', () => {
  it('returns 200 with the car when found and same company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [carRow()] });

    const res = await authedRequest('get', '/car/car-1');

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe('car-1');
  });

  it('returns 404 when carID not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await authedRequest('get', '/car/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 when car belongs to a different company', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [carRow({ company_id: 'other-company' })],
    });

    const res = await authedRequest('get', '/car/car-1');
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// GET /car/search/:mark/:model
// ─────────────────────────────────────────────
describe('GET /car/search/:mark/:model', () => {
  it('returns matching cars (case-insensitive)', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [carRow({ id: 'c1' }), carRow({ id: 'c2', car_number: 'XYZ' })],
    });

    const res = await authedRequest('get', '/car/search/bmw/320i');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('returns empty array (not 404) when no matches', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await authedRequest('get', '/car/search/Audi/A4');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

// ─────────────────────────────────────────────
// PATCH /car/:carID
// ─────────────────────────────────────────────
describe('PATCH /car/:carID', () => {
  it('partial update changes only the provided fields', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [carRow()] }) // getCarById
      .mockResolvedValueOnce({ rows: [{ ...carRow(), owner: 'Jane Updated' }] }); // UPDATE

    const res = await authedRequest('patch', '/car/car-1').send({ owner: 'Jane Updated' });

    expect(res.status).toBe(200);
    expect(res.body.data.owner).toBe('Jane Updated');
    // Confirm only the owner column was in the SET clause
    const updateCall = queryMock.mock.calls[1];
    expect(updateCall[0]).toMatch(/SET owner = \$1/);
  });

  it('returns 400 on empty body', async () => {
    const res = await authedRequest('patch', '/car/car-1').send({});
    expect(res.status).toBe(400);
  });

  it('returns 404 for non-existent carID', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] }); // getCarById

    const res = await authedRequest('patch', '/car/missing').send({ owner: 'X X' });
    expect(res.status).toBe(404);
  });

  it('returns 403 when car belongs to another company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [carRow({ company_id: 'other' })] });

    const res = await authedRequest('patch', '/car/car-1').send({ owner: 'X X' });
    expect(res.status).toBe(403);
  });

  it('returns 409 when changing carNumber conflicts with another car', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [carRow()] }) // getCarById
      .mockResolvedValueOnce({ rows: [{ id: 'other-car' }] }); // conflict check

    const res = await authedRequest('patch', '/car/car-1').send({ carNumber: 'NEWPLATE' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Plate number already in use');
  });

  it('changing carNumber to the same value does not trigger conflict check', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [carRow({ car_number: 'CB1234AB' })] }) // getCarById
      .mockResolvedValueOnce({ rows: [carRow({ car_number: 'CB1234AB' })] }); // UPDATE

    const res = await authedRequest('patch', '/car/car-1').send({ carNumber: 'CB1234AB' });

    expect(res.status).toBe(200);
    expect(queryMock).toHaveBeenCalledTimes(2); // no extra conflict-check query
  });
});

// ─────────────────────────────────────────────
// DELETE /car/:carID
// ─────────────────────────────────────────────
describe('DELETE /car/:carID', () => {
  it('returns 204 on successful delete', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [carRow()] }) // getCarById
      .mockResolvedValueOnce({ rows: [] });        // DELETE

    const res = await authedRequest('delete', '/car/car-1');
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('returns 404 if car does not exist', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await authedRequest('delete', '/car/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 if car belongs to another company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [carRow({ company_id: 'other' })] });

    const res = await authedRequest('delete', '/car/car-1');
    expect(res.status).toBe(403);
  });
});
