import type { Request } from 'express';
import type { AuthUser } from './auth-user.js';

export interface RequestWithUser extends Request {
  user?: AuthUser;
  requestId?: string;
}
