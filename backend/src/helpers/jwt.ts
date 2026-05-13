import jwt from 'jsonwebtoken';
import type { Response, CookieOptions } from 'express';
import { env } from '../config/env';
import type { AuthUserPayload } from '../types/models';

const TOKEN_EXPIRY = '24h';
const COOKIE_MAX_AGE = 24 * 60 * 60 * 1000;

export function signAuthToken(payload: AuthUserPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.IS_PROD,
    sameSite: env.IS_PROD ? 'strict' : 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie('token', token, cookieOptions());
}

export function clearAuthCookie(res: Response): void {
  const opts = cookieOptions();
  // Match the original cookie's path/options so the browser actually clears it.
  res.clearCookie('token', { httpOnly: opts.httpOnly, secure: opts.secure, sameSite: opts.sameSite, path: opts.path });
}
