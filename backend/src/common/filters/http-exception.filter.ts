import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

interface ErrorResponseBody {
  success: false;
  message: string;
  error: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const { message, error } = this.resolveErrorPayload(exception, status);

    this.logger.error(
      `[HttpExceptionFilter] ${error} → ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    const body: ErrorResponseBody = {
      success: false,
      message,
      error,
    };

    response.status(status).json(body);
  }

  private resolveErrorPayload(
    exception: unknown,
    status: number,
  ): { message: string; error: string } {
    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      const errorName = HttpStatus[status] ?? 'Error';

      if (typeof exceptionResponse === 'string') {
        return { message: exceptionResponse, error: errorName };
      }

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const payload = exceptionResponse as Record<string, unknown>;
        const rawMessage = payload.message;

        if (Array.isArray(rawMessage)) {
          return {
            message: rawMessage.join('; '),
            error: typeof payload.error === 'string' ? payload.error : errorName,
          };
        }

        if (typeof rawMessage === 'string') {
          return {
            message: rawMessage,
            error: typeof payload.error === 'string' ? payload.error : errorName,
          };
        }
      }

      return { message: exception.message, error: errorName };
    }

    if (exception instanceof Error) {
      return {
        message: exception.message || '服务器内部错误',
        error: 'Internal Server Error',
      };
    }

    return {
      message: '服务器内部错误',
      error: 'Internal Server Error',
    };
  }
}
