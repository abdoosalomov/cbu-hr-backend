import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import type { Request, Response } from 'express';

import { HEALTH_ROUTE, HTTP_HEADER } from '@/config/global-constants.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { mapPrismaError } from './prisma-exception.mapper.js';

interface ErrorBody {
    error: { message: string; fields?: Record<string, string> };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    catch(caught: unknown, host: ArgumentsHost): void {
        const exception = mapPrismaError(caught) ?? caught;
        const ctx = host.switchToHttp();
        const req = ctx.getRequest<Request>();
        const res = ctx.getResponse<Response>();

        if (!res.hasHeader(HTTP_HEADER.REQUEST_ID)) {
            res.setHeader(HTTP_HEADER.REQUEST_ID, randomUUID());
        }

        if (req.path === HEALTH_ROUTE && exception instanceof HttpException) {
            res.status(exception.getStatus()).json(exception.getResponse());
            return;
        }

        const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

        if (status >= 500) {
            this.logger.error(exception);
        }

        const message = status >= 500 ? ERROR_MESSAGES.common.internal : this.httpMessage(exception);
        const fields = status >= 500 ? undefined : this.httpFields(exception);
        const body: ErrorBody = { error: fields ? { message, fields } : { message } };
        res.status(status).json(body);
    }

    private httpFields(exception: unknown): Record<string, string> | undefined {
        if (!(exception instanceof HttpException)) return undefined;
        const body = exception.getResponse();
        if (typeof body !== 'object' || body === null || !('fields' in body)) return undefined;
        const { fields } = body;
        if (typeof fields !== 'object' || fields === null) return undefined;
        return Object.fromEntries(
            Object.entries(fields).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
        );
    }

    private httpMessage(exception: unknown): string {
        if (!(exception instanceof HttpException)) return ERROR_MESSAGES.common.badRequest;
        const body = exception.getResponse();
        if (typeof body === 'string') return body;
        if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
            return body.message;
        }
        return exception.message;
    }
}
