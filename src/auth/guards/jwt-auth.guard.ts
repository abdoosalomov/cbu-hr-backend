import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import type { Request } from 'express';

import type { AuthUser } from '../auth.types.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwt: JwtService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
        const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

        if (scheme !== 'Bearer' || !token) {
            throw new UnauthorizedException('Authentication required');
        }

        try {
            request.user = await this.jwt.verifyAsync<AuthUser>(token);
        } catch {
            throw new UnauthorizedException('Invalid or expired token');
        }

        return true;
    }
}
