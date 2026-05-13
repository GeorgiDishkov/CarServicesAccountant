/**
 * Auth integration tests. The DB layer is mocked at the pool level so these
 * tests don't require a running Postgres. End-to-end smoke tests with a real
 * DB are performed manually with curl (see plan Phase 1.8).
 */

import bcrypt from 'bcrypt';

// Mock the pool BEFORE importing the app/services.
const queryMock   = jest.fn();
const connectMock = jest.fn();
const clientQueryMock = jest.fn();
const clientReleaseMock = jest.fn();

jest.mock('../db', () => ({
  pool: {
    query:   (...args: unknown[]) => queryMock(...args),
    connect: () => connectMock(),
    on:      jest.fn(),
  },
  setCompanyContext: jest.fn(),
  healthCheck: jest.fn().mockResolvedValue(undefined),
}));

import request from 'supertest';
import { app } from '../server';

beforeEach(() => {
  queryMock.mockReset();
  connectMock.mockReset();
  clientQueryMock.mockReset();
  clientReleaseMock.mockReset();

  connectMock.mockResolvedValue({
    query:   clientQueryMock,
    release: clientReleaseMock,
  });
});

// ─────────────────────────────────────────────
// POST /auth/register/company
// ─────────────────────────────────────────────
describe('POST /auth/register/company', () => {
  it('returns 201 with token + sets cookie on valid registration', async () => {
    queryMock
      // findCompanyByEmail → none
      .mockResolvedValueOnce({ rows: [] });
    clientQueryMock
      // BEGIN
      .mockResolvedValueOnce({})
      // INSERT company
      .mockResolvedValueOnce({
        rows: [{
          id: 'company-1',
          username: 'acme',
          email: 'acme@test.com',
          password: 'hashed',
          role: 'company',
          created_at: 't',
          updated_at: 't',
        }],
      })
      // INSERT cash_box
      .mockResolvedValueOnce({})
      // COMMIT
      .mockResolvedValueOnce({});

    const res = await request(app)
      .post('/auth/register/company')
      .send({ email: 'acme@test.com', username: 'acme', password: 'pass123', rePassword: 'pass123' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      id: 'company-1',
      username: 'acme',
      email: 'acme@test.com',
      role: 'company',
    });
    expect(res.body.data.token).toEqual(expect.any(String));
    expect([res.headers['set-cookie']].flat().join(';')).toMatch(/token=/);
    expect(res.body.data.password).toBeUndefined();
  });

  it('returns 400 when passwords do not match', async () => {
    const res = await request(app)
      .post('/auth/register/company')
      .send({ email: 'alice@test.com', username: 'ac', password: 'pass123', rePassword: 'NOPE456' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('returns 409 when email is already registered', async () => {
    queryMock.mockResolvedValueOnce({
      rows: [{ id: 'c1', username: 'x', email: 'alice@test.com', password: 'h', role: 'company', created_at: 't', updated_at: 't' }],
    });

    const res = await request(app)
      .post('/auth/register/company')
      .send({ email: 'alice@test.com', username: 'acme', password: 'pass123', rePassword: 'pass123' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Email already registered');
  });

  it('returns 400 on invalid email format', async () => {
    const res = await request(app)
      .post('/auth/register/company')
      .send({ email: 'not-an-email', username: 'acme', password: 'pass123', rePassword: 'pass123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('inserts a cash_boxes row inside the registration transaction', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] }); // findCompanyByEmail
    clientQueryMock
      .mockResolvedValueOnce({})  // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 'company-2', username: 'acme2', email: 'a2@test.com', password: 'h', role: 'company', created_at: 't', updated_at: 't' }],
      })  // INSERT company
      .mockResolvedValueOnce({})  // INSERT cash_box
      .mockResolvedValueOnce({}); // COMMIT

    const res = await request(app)
      .post('/auth/register/company')
      .send({ email: 'a2@test.com', username: 'acme2', password: 'pass123', rePassword: 'pass123' });

    // Sanity: registration should succeed
    expect(res.status).toBe(201);

    // Verify the cash_boxes INSERT was called with the new company's id
    const cashBoxCall = clientQueryMock.mock.calls.find(
      (call) => typeof call[0] === 'string' && /INSERT INTO cash_boxes/i.test(call[0]),
    );
    expect(cashBoxCall).toBeDefined();
    expect(cashBoxCall![1]).toEqual(['company-2']);
  });
});

// ─────────────────────────────────────────────
// POST /auth/register (employee)
// ─────────────────────────────────────────────
describe('POST /auth/register (employee)', () => {
  it('returns 201 on valid registration', async () => {
    queryMock
      // findCompanyById → exists
      .mockResolvedValueOnce({ rows: [{ id: 'c1', username: 'co', email: 'admin@test.com', password: 'h', role: 'company', created_at: 't', updated_at: 't' }] })
      // findEmployerByEmail → none
      .mockResolvedValueOnce({ rows: [] })
      // INSERT employer
      .mockResolvedValueOnce({
        rows: [{
          id: 'e1',
          company_id: 'c1',
          username: 'bob',
          email: 'bob@co.com',
          password: 'hashed',
          phone_number: '555',
          role: 'employee',
          created_at: 't',
          updated_at: 't',
        }],
      });

    const res = await request(app)
      .post('/auth/register')
      .send({
        email: 'bob@co.com', username: 'bob', password: 'pass123', rePassword: 'pass123',
        phoneNumber: '555', role: 'employee', companyID: 'c1',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.username).toBe('bob');
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.password).toBeUndefined();
  });

  it('returns 404 when companyID does not exist', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] }); // findCompanyById → none

    const res = await request(app)
      .post('/auth/register')
      .send({
        email: 'b@c.com', username: 'bob', password: 'pass123', rePassword: 'pass123',
        phoneNumber: '555', role: 'employee', companyID: 'nope',
      });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Company not found');
  });

  it('returns 400 when role is invalid', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({
        email: 'b@c.com', username: 'bob', password: 'pass123', rePassword: 'pass123',
        phoneNumber: '555', role: 'wizard', companyID: 'c1',
      });

    expect(res.status).toBe(400);
  });

  it('returns 400 when passwords do not match', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({
        email: 'b@c.com', username: 'bob', password: 'pass123', rePassword: 'DIFFERENT',
        phoneNumber: '555', role: 'employee', companyID: 'c1',
      });

    expect(res.status).toBe(400);
  });

  it('returns 409 when employee email is already registered', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [{ id: 'c1', username: 'co', email: 'admin@test.com', password: 'h', role: 'company', created_at: 't', updated_at: 't' }] }) // findCompanyById
      .mockResolvedValueOnce({ rows: [{ id: 'existing', company_id: 'c1', username: 'taken', email: 'taken@test.com', password: 'h', phone_number: '5', role: 'employee', created_at: 't', updated_at: 't' }] }); // findEmployerByEmail

    const res = await request(app)
      .post('/auth/register')
      .send({
        email: 'taken@test.com', username: 'bob', password: 'pass123', rePassword: 'pass123',
        phoneNumber: '555', role: 'employee', companyID: 'c1',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Email already registered');
  });
});

// ─────────────────────────────────────────────
// POST /auth/login (employee)
// ─────────────────────────────────────────────
describe('POST /auth/login (employee)', () => {
  it('returns 200 + token + employer + company on valid credentials', async () => {
    const hash = await bcrypt.hash('secret', 12);
    queryMock
      // findEmployerByEmail
      .mockResolvedValueOnce({
        rows: [{
          id: 'e1', company_id: 'c1', username: 'bob', email: 'bob@test.com', password: hash,
          phone_number: '5', role: 'employee', created_at: 't', updated_at: 't',
        }],
      })
      // findCompanyById
      .mockResolvedValueOnce({
        rows: [{ id: 'c1', username: 'co', email: 'admin@test.com', password: 'h', role: 'company', created_at: 't', updated_at: 't' }],
      });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'bob@test.com', password: 'secret' });

    expect(res.status).toBe(200);
    expect(res.body.data.employer.id).toBe('e1');
    expect(res.body.data.company.id).toBe('c1');
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.employer.password).toBeUndefined();
    expect([res.headers['set-cookie']].flat().join(';')).toMatch(/token=/);
  });

  it('returns 404 on unknown email', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'ghost@test.com', password: 'secret' });

    expect(res.status).toBe(404);
  });

  it('returns 401 on wrong password', async () => {
    const hash = await bcrypt.hash('correct', 12);
    queryMock.mockResolvedValueOnce({
      rows: [{
        id: 'e1', company_id: 'c1', username: 'bob', email: 'bob@test.com', password: hash,
        phone_number: '5', role: 'employee', created_at: 't', updated_at: 't',
      }],
    });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'bob@test.com', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });
});

// ─────────────────────────────────────────────
// POST /auth/login/company
// ─────────────────────────────────────────────
describe('POST /auth/login/company', () => {
  it('returns 200 with company, cashBoxId, employers, token', async () => {
    const hash = await bcrypt.hash('s3cret', 12);
    queryMock
      // findCompanyByEmail
      .mockResolvedValueOnce({
        rows: [{ id: 'c1', username: 'co', email: 'admin@test.com', password: hash, role: 'company', created_at: 't', updated_at: 't' }],
      })
      // listEmployersForCompany
      .mockResolvedValueOnce({
        rows: [
          { id: 'e1', company_id: 'c1', username: 'a', email: 'a@test.com', phone_number: '5', role: 'employee', created_at: 't', updated_at: 't' },
          { id: 'e2', company_id: 'c1', username: 'b', email: 'b@test.com', phone_number: '6', role: 'admin',    created_at: 't', updated_at: 't' },
        ],
      })
      // getCashboxIdForCompany
      .mockResolvedValueOnce({ rows: [{ id: 'cb-1' }] });

    const res = await request(app)
      .post('/auth/login/company')
      .send({ email: 'admin@test.com', password: 's3cret' });

    expect(res.status).toBe(200);
    expect(res.body.data.company.id).toBe('c1');
    expect(res.body.data.cashBoxId).toBe('cb-1');
    expect(res.body.data.employers).toHaveLength(2);
    expect(res.body.data.employers[0].password).toBeUndefined();
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  it('returns 401 on wrong password', async () => {
    const hash = await bcrypt.hash('right', 12);
    queryMock.mockResolvedValueOnce({
      rows: [{ id: 'c1', username: 'co', email: 'admin@test.com', password: hash, role: 'company', created_at: 't', updated_at: 't' }],
    });

    const res = await request(app)
      .post('/auth/login/company')
      .send({ email: 'admin@test.com', password: 'wrong' });

    expect(res.status).toBe(401);
  });

  it('returns 404 on unknown company email', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] }); // findCompanyByEmail → none

    const res = await request(app)
      .post('/auth/login/company')
      .send({ email: 'ghost@test.com', password: 'whatever' });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Account not found');
  });
});

// ─────────────────────────────────────────────
// POST /auth/logout
// ─────────────────────────────────────────────
describe('POST /auth/logout', () => {
  it('returns 200 and clears the cookie', async () => {
    const res = await request(app).post('/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.data.message).toBe('Signed out successfully');
    // clearCookie sets an expired Set-Cookie header
    expect([res.headers['set-cookie']].flat().join(';')).toMatch(/token=;/i);
  });

  it('is idempotent — returns 200 even when a valid token cookie is sent', async () => {
    const token = require('jsonwebtoken').sign(
      { id: 'x', role: 'r', companyId: 'c', type: 'employer' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );
    const res = await request(app).post('/auth/logout').set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect([res.headers['set-cookie']].flat().join(';')).toMatch(/token=;/i);
  });
});

// ─────────────────────────────────────────────
// GET /auth/protection
// ─────────────────────────────────────────────
describe('GET /auth/protection', () => {
  it('returns 401 with no token', async () => {
    const res = await request(app).get('/auth/protection');
    expect(res.status).toBe(401);
  });

  it('returns 200 with a fresh token for a valid employer JWT', async () => {
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { id: 'e1', role: 'employee', companyId: 'c1', type: 'employer' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );
    queryMock.mockResolvedValueOnce({
      rows: [{
        id: 'e1', company_id: 'c1', username: 'bob', email: 'bob@test.com', password: 'h',
        phone_number: '5', role: 'employee', created_at: 't', updated_at: 't',
      }],
    });

    const res = await request(app)
      .get('/auth/protection')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.type).toBe('employer');
    expect(res.body.data.user.id).toBe('e1');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  it('returns 401 when the account no longer exists', async () => {
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { id: 'ghost', role: 'company', companyId: 'ghost', type: 'company' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );
    queryMock.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get('/auth/protection')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Account no longer exists');
  });

  it('returns 200 with type: company for a valid company JWT', async () => {
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { id: 'c1', role: 'company', companyId: 'c1', type: 'company' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );
    queryMock.mockResolvedValueOnce({
      rows: [{ id: 'c1', username: 'acme', email: 'admin@test.com', password: 'h', role: 'company', created_at: 't', updated_at: 't' }],
    });

    const res = await request(app)
      .get('/auth/protection')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.type).toBe('company');
    expect(res.body.data.user.id).toBe('c1');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.token).toEqual(expect.any(String));
    expect([res.headers['set-cookie']].flat().join(';')).toMatch(/token=/);
  });

  it('returns 401 on an expired token (distinct from no token)', async () => {
    const jwt = require('jsonwebtoken');
    const expired = jwt.sign(
      { id: 'e1', role: 'employee', companyId: 'c1', type: 'employer' },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' },
    );
    const res = await request(app)
      .get('/auth/protection')
      .set('Cookie', `token=${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it('issues a token with a fresh expiry (later than the input token)', async () => {
    const jwt = require('jsonwebtoken');
    const oldToken = jwt.sign(
      { id: 'e1', role: 'employee', companyId: 'c1', type: 'employer' },
      process.env.JWT_SECRET,
      { expiresIn: '60s' },
    );
    const oldExp = (jwt.decode(oldToken) as any).exp;

    queryMock.mockResolvedValueOnce({
      rows: [{ id: 'e1', company_id: 'c1', username: 'bob', email: 'bob@test.com', password: 'h', phone_number: '5', role: 'employee', created_at: 't', updated_at: 't' }],
    });

    // Wait at least 1 second so iat advances (jwt iat is second-precision)
    await new Promise((r) => setTimeout(r, 1100));

    const res = await request(app)
      .get('/auth/protection')
      .set('Cookie', `token=${oldToken}`);

    expect(res.status).toBe(200);
    const newExp = (jwt.decode(res.body.data.token) as any).exp;
    expect(newExp).toBeGreaterThan(oldExp);
  });
});
