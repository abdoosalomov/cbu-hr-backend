import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import type { Request, Response } from 'express';

interface ErrorBody {
    error: { message: string; fields?: Record<string, string> };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    catch(exception: unknown, host: ArgumentsHost): void {
        const ctx = host.switchToHttp();
        const req = ctx.getRequest<Request>();
        const res = ctx.getResponse<Response>();

        if (!res.hasHeader('X-Request-Id')) {
            res.setHeader('X-Request-Id', randomUUID());
        }

        if (req.path === '/api/health' && exception instanceof HttpException) {
            res.status(exception.getStatus()).json(exception.getResponse());
            return;
        }

        const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

        if (status >= 500) {
            this.logger.error(exception);
        }

        const message = status >= 500 ? 'Внутренняя ошибка сервера' : this.httpMessage(exception);
        const body: ErrorBody = { error: { message } };
        res.status(status).json(body);
    }

    private httpMessage(exception: unknown): string {
        if (!(exception instanceof HttpException)) return 'Ошибка запроса';
        const body = exception.getResponse();
        if (typeof body === 'string') return body;
        if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
            return body.message;
        }
        return exception.message;
    }
}
