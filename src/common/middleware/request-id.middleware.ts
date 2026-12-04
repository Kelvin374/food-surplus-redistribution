import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { RequestWithUser } from '../types/request-with-user.js';

export function requestIdMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const header = request.headers['x-request-id'];
  const candidate = Array.isArray(header) ? header[0] : header;
  const requestId =
    candidate && /^[A-Za-z0-9._-]{8,128}$/.test(candidate)
      ? candidate
      : randomUUID();

  (request as RequestWithUser).requestId = requestId;
  response.setHeader('x-request-id', requestId);
  next();
}
