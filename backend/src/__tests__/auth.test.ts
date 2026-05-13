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
});
