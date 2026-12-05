import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, Observable } from 'rxjs';

import { SKIP_ENVELOPE_KEY } from '@/common/decorators/skip-envelope.decorator.js';
import { Paginated } from '@/common/pagination/paginated.js';

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
    constructor(private readonly reflector: Reflector) {}

    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        const skip = this.reflector.getAllAndOverride<boolean | undefined>(SKIP_ENVELOPE_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (skip) return next.handle();

        return next
            .handle()
            .pipe(
                map((result: unknown) =>
                    result instanceof Paginated ? { data: result.items, meta: result.meta } : { data: result },
                ),
            );
    }
}
