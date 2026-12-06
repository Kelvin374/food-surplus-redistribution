import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { RequestWithUser } from '../types/request-with-user.js';

interface PrismaLikeError {
  code?: string;
  meta?: Record<string, unknown>;
  message?: string;
}

const PRISMA_CODE_MAP: Record<string, { status: number; message: string }> = {
  P2000: { status: HttpStatus.BAD_REQUEST, message: 'A value is too long' },
  P2002: { status: HttpStatus.CONFLICT, message: 'Resource already exists' },
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    message: 'Related record does not exist',
  },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'Resource not found' },
  P2034: {
    status: HttpStatus.CONFLICT,
    message: 'The operation conflicted with another request; please retry',
  },
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithUser>();
    const requestId = request.requestId;
    const path = request.originalUrl ?? request.url;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'Internal server error';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      error = exception.name;
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const payload = body as Record<string, unknown>;
        message =
          (payload.message as string | string[] | undefined) ?? exception.message;
        details = payload.details ?? payload.errors;
        if (Array.isArray(message)) {
          error = 'Validation Error';
          details = message;
        }
      }
    } else {
      const prismaError = exception as PrismaLikeError;
      const mapped = prismaError.code
        ? PRISMA_CODE_MAP[prismaError.code]
        : undefined;

      if (mapped) {
        status = mapped.status;
        error = HttpStatus[status] ?? 'Error';
        message = mapped.message;
        details = prismaError.meta;
      } else {
        this.logger.error(
          exception instanceof Error ? exception.stack : String(exception),
          undefined,
          'UnhandledException',
        );
      }
    }

    if (status >= 500) {
      message = 'Internal server error';
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      error,
      message,
      ...(details !== undefined ? { details } : {}),
      path,
      timestamp: new Date().toISOString(),
      ...(requestId ? { requestId } : {}),
    });
  }
}
