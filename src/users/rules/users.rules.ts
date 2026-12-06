import { ForbiddenException } from '@nestjs/common';

import type { AuthUser } from '@/auth/types/auth.types.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { UserRole } from '@/generated/prisma/client.js';

export interface TargetUser {
    id: number;
    role: UserRole;
}

export function assertCanChangeStatus(actor: AuthUser, target: TargetUser): void {
    if (target.id === actor.id) throw new ForbiddenException(ERROR_MESSAGES.users.ownStatus);
    if (target.role === UserRole.SUPERADMIN) throw new ForbiddenException(ERROR_MESSAGES.users.superadminStatus);
    if (actor.role === UserRole.ADMIN && target.role !== UserRole.VIEWER) {
        throw new ForbiddenException(ERROR_MESSAGES.users.adminManagesViewersOnly);
    }
}

export function assertCanChangeRole(actor: AuthUser, target: TargetUser): void {
    if (target.id === actor.id) throw new ForbiddenException(ERROR_MESSAGES.users.ownRole);
    if (target.role === UserRole.SUPERADMIN) throw new ForbiddenException(ERROR_MESSAGES.users.superadminRole);
}
