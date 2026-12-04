import { ForbiddenException } from '@nestjs/common';

import type { AuthUser } from '../auth/auth.types.js';
import { UserRole } from '../generated/prisma/client.js';

export interface TargetUser {
    id: number;
    role: UserRole;
}

export function assertCanChangeStatus(actor: AuthUser, target: TargetUser): void {
    if (target.id === actor.id) throw new ForbiddenException('You cannot change your own status');
    if (target.role === UserRole.SUPERADMIN) throw new ForbiddenException('SUPERADMIN status cannot be changed');
    if (actor.role === UserRole.ADMIN && target.role !== UserRole.VIEWER) {
        throw new ForbiddenException('ADMIN can manage only VIEWER accounts');
    }
}

export function assertCanChangeRole(actor: AuthUser, target: TargetUser): void {
    if (target.id === actor.id) throw new ForbiddenException('You cannot change your own role');
    if (target.role === UserRole.SUPERADMIN) throw new ForbiddenException('SUPERADMIN role cannot be changed');
}
