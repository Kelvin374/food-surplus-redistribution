import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RequestWithUser } from '../types/request-with-user.js';

export const CurrentUser = createParamDecorator(
  (property: keyof NonNullable<RequestWithUser['user']> | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    if (!user) return undefined;
    return property ? user[property] : user;
  },
);
