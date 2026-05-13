import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { extractUser } from '../middleware/auth';
import { requireAuth } from '../middleware/requireAuth';
import { requireCompany } from '../middleware/requireCompany';

const JWT_SECRET = process.env.JWT_SECRET!;

function mockReq(overrides: Partial<Request> = {}): Request {
  return {
    cookies: {},
    headers: {},
    ...overrides,
  } as unknown as Request;
}

function mockRes(): Response {
  const res = {} as any;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res as Response;
}

describe('extractUser', () => {
  it('sets req.user from a valid JWT cookie', () => {
    const payload = { id: 'u1', role: 'employee', companyId: 'c1', type: 'employer' as const };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
    const req = mockReq({ cookies: { token } } as any);
    const res = mockRes();
    const next = jest.fn();

    extractUser(req, res, next);

    expect(req.user).toMatchObject(payload);
    expect(next).toHaveBeenCalled();
  });

  it('sets req.user from x-authorization Bearer header', () => {
    const payload = { id: 'u2', role: 'company', companyId: 'c2', type: 'company' as const };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
    const req = mockReq({ headers: { 'x-authorization': `Bearer ${token}` } } as any);
    const res = mockRes();
    const next = jest.fn();

    extractUser(req, res, next);

    expect(req.user).toMatchObject(payload);
    expect(next).toHaveBeenCalled();
  });

  it('leaves req.user undefined when token is expired', () => {
    const token = jwt.sign({ id: 'u3', role: 'x', companyId: 'c3', type: 'employer' }, JWT_SECRET, { expiresIn: '-10s' });
    const req = mockReq({ cookies: { token } } as any);
    const res = mockRes();
    const next = jest.fn();

    extractUser(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
  });

  it('leaves req.user undefined when no token is present', () => {
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    extractUser(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
  });

  it('leaves req.user undefined when token is malformed', () => {
    const req = mockReq({ cookies: { token: 'not-a-jwt' } } as any);
    const res = mockRes();
    const next = jest.fn();

    extractUser(req, res, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalled();
  });
});

describe('requireAuth', () => {
  it('calls next() when req.user is set', () => {
    const req = mockReq({ user: { id: 'x', role: 'r', companyId: 'c', type: 'employer' } } as any);
    const res = mockRes();
    const next = jest.fn();

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 401 when req.user is missing', () => {
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required' });
    expect(next).not.toHaveBeenCalled();
  });
});

describe('requireCompany', () => {
  it('calls next() and sets req.companyId when header is valid', () => {
    const req = mockReq({ headers: { 'x-company-id': 'company-xyz' } } as any);
    const res = mockRes();
    const next = jest.fn();

    requireCompany(req, res, next);

    expect(req.companyId).toBe('company-xyz');
    expect(next).toHaveBeenCalled();
  });

  it('returns 400 when x-company-id is missing', () => {
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    requireCompany(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'x-company-id header is required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 400 when x-company-id is empty', () => {
    const req = mockReq({ headers: { 'x-company-id': '   ' } } as any);
    const res = mockRes();
    const next = jest.fn();

    requireCompany(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'x-company-id is invalid' });
    expect(next).not.toHaveBeenCalled();
  });
});
