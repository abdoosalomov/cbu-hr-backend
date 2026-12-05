import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import type { Request } from 'express';

import { UserStatus } from '../../generated/prisma/client.js';
import { UserRepository } from '../../users/user.repository.js';
import type { AuthUser, JwtPayload } from '../auth.types.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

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
        if (!token) throw new UnauthorizedException('Authentication required');

        const payload = await this.jwt.verifyAsync<JwtPayload>(token).catch(() => {
            throw new UnauthorizedException('Invalid or expired token');
        });

        const user = await this.users.findSessionUser(payload.sub);
        if (!user) throw new UnauthorizedException('Invalid or expired token');
        if (user.status !== UserStatus.ACTIVE) throw new ForbiddenException('Account is not active');

        request.user = { id: user.id, login: user.login, role: user.role };
        return true;
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
        return scheme === 'Bearer' ? token : undefined;
    }
}
