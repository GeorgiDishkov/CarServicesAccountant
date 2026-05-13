/**
 * Employer endpoint tests. DB mocked at the pool level.
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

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

function authedRequest(method: 'get' | 'patch' | 'delete', path: string) {
  const token = jwt.sign(
    { id: 'e1', role: 'admin', companyId: COMPANY_ID, type: 'employer' },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
  return request(app)[method](path)
    .set('Cookie', `token=${token}`)
    .set('x-company-id', COMPANY_ID);
}

function employerRow(overrides: Partial<{ id: string; company_id: string; password: string }> = {}) {
  return {
    id: overrides.id ?? 'emp-1',
    company_id: overrides.company_id ?? COMPANY_ID,
    username: 'bob',
    email: 'bob@test.com',
    password: overrides.password ?? 'hashed',
    phone_number: '0888123456',
    role: 'employee',
    created_at: 't',
    updated_at: 't',
  };
}

beforeEach(() => queryMock.mockReset());

// ─────────────────────────────────────────────
// GET /employers
// ─────────────────────────────────────────────
describe('GET /employers', () => {
  it('returns paginated employers without passwords', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [
        { ...employerRow({ id: 'e1' }), password: '', total_count: '2' },
        { ...employerRow({ id: 'e2' }), password: '', total_count: '2' },
      ],
    });

    const res = await authedRequest('get', '/employers');
    expect(res.status).toBe(200);
    expect(res.body.data.employers).toHaveLength(2);
    // No password field in any item
    for (const emp of res.body.data.employers) {
      expect(emp.password).toBeUndefined();
    }
    expect(res.body.data.total).toBe(2);
  });

  it('returns empty list with total=0 when no employers', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await authedRequest('get', '/employers');
    expect(res.status).toBe(200);
    expect(res.body.data.employers).toEqual([]);
    expect(res.body.data.total).toBe(0);
  });
});

// ─────────────────────────────────────────────
// GET /employers/:empId
// ─────────────────────────────────────────────
describe('GET /employers/:empId', () => {
  it('returns 200 with employer (no password)', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ ...employerRow(), password: '' }] });

    const res = await authedRequest('get', '/employers/emp-1');
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe('emp-1');
    expect(res.body.data.password).toBeUndefined();
  });

  it('returns 404 when not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('get', '/employers/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 when from a different company', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [{ ...employerRow({ company_id: 'other' }), password: '' }],
    });
    const res = await authedRequest('get', '/employers/emp-1');
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// PATCH /employers/:employerID
// ─────────────────────────────────────────────
describe('PATCH /employers/:employerID', () => {
  it('profile update (email only) → 200', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [employerRow()] }) // SELECT
      .mockResolvedValueOnce({ rows: [] });             // UPDATE

    const res = await authedRequest('patch', '/employers/emp-1').send({ email: 'new@test.com' });
    expect(res.status).toBe(200);
    expect(res.body.data.message).toBe('Employer updated successfully');

    // Confirm the UPDATE query targeted the email column
    const updateCall = queryMock.mock.calls[1];
    expect(updateCall[0]).toMatch(/SET email = \$1/);
  });

  it('password change with correct oldPassword → 200', async () => {
    const oldHash = await bcrypt.hash('oldpass1', 12);
    queryMock
      .mockResolvedValueOnce({ rows: [employerRow({ password: oldHash })] }) // SELECT
      .mockResolvedValueOnce({ rows: [] });                                  // UPDATE password

    const res = await authedRequest('patch', '/employers/emp-1').send({
      oldPassword: 'oldpass1',
      password:    'newpass2',
      rePassword:  'newpass2',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.message).toBe('Employer updated successfully');
  });

  it('password change with wrong oldPassword → 401', async () => {
    const realHash = await bcrypt.hash('correctpw', 12);
    queryMock.mockResolvedValueOnce({ rows: [employerRow({ password: realHash })] });

    const res = await authedRequest('patch', '/employers/emp-1').send({
      oldPassword: 'wrongpw',
      password:    'newpass1',
      rePassword:  'newpass1',
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Current password is incorrect');
  });

  it('password change with mismatched password/rePassword → 400', async () => {
    const res = await authedRequest('patch', '/employers/emp-1').send({
      oldPassword: 'whatever',
      password:    'newpass1',
      rePassword:  'DIFFERENT',
    });
    expect(res.status).toBe(400);
  });

  it('partial password fields (only password) → 400 (all three required together)', async () => {
    const res = await authedRequest('patch', '/employers/emp-1').send({
      password: 'newpass1',
    });
    expect(res.status).toBe(400);
  });

  it('invalid role value → 400', async () => {
    const res = await authedRequest('patch', '/employers/emp-1').send({ role: 'wizard' });
    expect(res.status).toBe(400);
  });

  it('empty body → 400', async () => {
    const res = await authedRequest('patch', '/employers/emp-1').send({});
    expect(res.status).toBe(400);
  });

  it('non-existent employerID → 404', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('patch', '/employers/missing').send({ email: 'new@test.com' });
    expect(res.status).toBe(404);
  });

  it('different company → 403', async () => {
    queryMock.mockResolvedValueOnce({ rows: [employerRow({ company_id: 'other' })] });
    const res = await authedRequest('patch', '/employers/emp-1').send({ email: 'new@test.com' });
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────
// DELETE /employers/:employerID
// ─────────────────────────────────────────────
describe('DELETE /employers/:employerID', () => {
  it('returns 204 on success', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [{ id: 'emp-1', company_id: COMPANY_ID }] }) // SELECT
      .mockResolvedValueOnce({ rows: [] });                                       // DELETE

    const res = await authedRequest('delete', '/employers/emp-1');
    expect(res.status).toBe(204);
  });

  it('returns 404 when not found', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });
    const res = await authedRequest('delete', '/employers/missing');
    expect(res.status).toBe(404);
  });

  it('returns 403 when from a different company', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ id: 'emp-1', company_id: 'other' }] });
    const res = await authedRequest('delete', '/employers/emp-1');
    expect(res.status).toBe(403);
  });
});
