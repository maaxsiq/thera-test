import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { StructuredLogger } from './structured-logger.service';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: StructuredLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap(() => {
        this.logger.log(
          {
            event: 'http_request_completed',
            method: request.method,
            path: request.originalUrl,
            statusCode: response.statusCode,
            durationMs: Date.now() - startedAt,
          },
          HttpLoggingInterceptor.name,
        );
      }),
      catchError((error: Error & { status?: number }) => {
        this.logger.error(
          {
            event: 'http_request_failed',
            method: request.method,
            path: request.originalUrl,
            statusCode: error.status ?? 500,
            durationMs: Date.now() - startedAt,
            errorName: error.name,
            message: error.message,
          },
          error.stack,
          HttpLoggingInterceptor.name,
        );
        return throwError(() => error);
      }),
    );
  }
}
