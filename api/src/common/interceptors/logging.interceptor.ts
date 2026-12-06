import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { tap, type Observable } from 'rxjs';
import type { RequestWithUser } from '../types/request-with-user.js';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = Date.now();
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, originalUrl, ip } = request;

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log(
            JSON.stringify({
              method,
              path: originalUrl,
              statusCode: response.statusCode,
              durationMs: Date.now() - startedAt,
              userId: request.user?.id ?? null,
              ip,
              requestId: request.requestId ?? null,
            }),
          );
        },
        error: (error: Error) => {
          this.logger.warn(
            JSON.stringify({
              method,
              path: originalUrl,
              statusCode: response.statusCode,
              durationMs: Date.now() - startedAt,
              userId: request.user?.id ?? null,
              error: error.message,
              requestId: request.requestId ?? null,
            }),
          );
        },
      }),
    );
  }
}
