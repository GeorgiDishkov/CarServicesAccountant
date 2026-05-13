// Mock the DB module BEFORE importing the app to avoid real DB connections in tests
jest.mock('../db', () => ({
  pool: { query: jest.fn(), on: jest.fn() },
  setCompanyContext: jest.fn(),
  healthCheck: jest.fn().mockResolvedValue(undefined),
}));

import request from 'supertest';
import { app } from '../server';
import { ok, badRequest } from '../helpers/response';

describe('Server foundation', () => {
  it('GET / returns 200 with API status', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok', service: 'car-services-backend' } });
  });

  it('unknown route returns 404', async () => {
    const res = await request(app).get('/this-route-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Route not found' });
  });
});

describe('Response helpers', () => {
  function mockRes() {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn().mockReturnThis();
    const send = jest.fn().mockReturnThis();
    return { status, json, send } as any;
  }

  it('ok() returns 200 with { data }', () => {
    const res = mockRes();
    ok(res, { foo: 'bar' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ data: { foo: 'bar' } });
  });

  it('badRequest() returns 400 with { error }', () => {
    const res = mockRes();
    badRequest(res, 'oops');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'oops' });
  });
});
