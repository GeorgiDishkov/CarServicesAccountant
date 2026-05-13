import type { Response } from 'express';

export function ok<T>(res: Response, data: T): Response {
  return res.status(200).json({ data });
}

export function created<T>(res: Response, data: T): Response {
  return res.status(201).json({ data });
}

export function noContent(res: Response): Response {
  return res.status(204).send();
}

export function badRequest(res: Response, error = 'Bad request'): Response {
  return res.status(400).json({ error });
}

export function unauthorized(res: Response, error = 'Authentication required'): Response {
  return res.status(401).json({ error });
}

export function forbidden(res: Response, error = 'Access denied'): Response {
  return res.status(403).json({ error });
}

export function notFound(res: Response, error = 'Not found'): Response {
  return res.status(404).json({ error });
}

export function conflict(res: Response, error = 'Conflict'): Response {
  return res.status(409).json({ error });
}

export function serverError(res: Response, error = 'Internal server error'): Response {
  return res.status(500).json({ error });
}
