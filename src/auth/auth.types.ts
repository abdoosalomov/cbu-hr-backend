import type { UserRole } from '../generated/prisma/client.js';

export interface JwtPayload {
    sub: number;
}

export interface AuthUser {
    id: number;
    login: string;
    role: UserRole;
}
