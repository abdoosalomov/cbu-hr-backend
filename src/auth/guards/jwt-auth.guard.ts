import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import type { Request } from 'express';

import { UserStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser, JwtPayload } from '../auth.types.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private readonly jwt: JwtService,
        private readonly prisma: PrismaService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
        const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

        if (scheme !== 'Bearer' || !token) {
            throw new UnauthorizedException('Authentication required');
        }

        const payload = await this.jwt.verifyAsync<JwtPayload>(token).catch(() => {
            throw new UnauthorizedException('Invalid or expired token');
        });

        const user = await this.prisma.user.findUnique({
            where: { id: payload.sub },
            select: { id: true, login: true, role: true, status: true },
        });

        if (!user) throw new UnauthorizedException('Invalid or expired token');
        if (user.status !== UserStatus.ACTIVE) throw new ForbiddenException('Account is not active');

        request.user = { id: user.id, login: user.login, role: user.role };
        return true;
    }
}
