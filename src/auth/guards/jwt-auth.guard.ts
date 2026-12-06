import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import type { Request } from 'express';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { AUTH_SCHEME } from '@/config/global-constants.js';
import { UserStatus } from '@/generated/prisma/client.js';
import { UserRepository } from '@/users/user.repository.js';
import type { AuthUser, JwtPayload } from '@/auth/types/auth.types.js';
import { IS_PUBLIC_KEY } from '@/auth/decorators/public.decorator.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly jwt: JwtService,
        private readonly users: UserRepository,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic) return true;

        const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
        const token = this.extractTokenFromHeader(request);
        if (!token) throw new UnauthorizedException(ERROR_MESSAGES.auth.unauthenticated);

        const payload = await this.jwt.verifyAsync<JwtPayload>(token).catch(() => {
            throw new UnauthorizedException(ERROR_MESSAGES.auth.sessionExpired);
        });

        const user = await this.users.findSessionUser(payload.sub);
        if (!user) throw new UnauthorizedException(ERROR_MESSAGES.auth.sessionExpired);
        if (user.status !== UserStatus.ACTIVE) throw new ForbiddenException(ERROR_MESSAGES.auth.inactive);

        request.user = { id: user.id, login: user.login, role: user.role };
        return true;
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
        return scheme === AUTH_SCHEME ? token : undefined;
    }
}
