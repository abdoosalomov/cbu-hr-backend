import type { UserRole } from '../generated/prisma/client.js';

export interface AuthUser {
    sub: number;
    login: string;
    role: UserRole;
}
