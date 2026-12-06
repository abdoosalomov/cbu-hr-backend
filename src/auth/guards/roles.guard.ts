import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import type { UserRole } from '@/generated/prisma/client.js';
import type { AuthUser } from '@/auth/types/auth.types.js';
import { ROLES_KEY } from '@/auth/decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const required = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (!required || required.length === 0) return true;

        const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
        if (!user || !required.includes(user.role)) {
            throw new ForbiddenException(ERROR_MESSAGES.auth.forbidden);
        }

        return true;
    }
}
