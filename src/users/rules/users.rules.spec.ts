import { ForbiddenException } from '@nestjs/common';

import type { AuthUser } from '@/auth/types/auth.types.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { UserRole } from '@/generated/prisma/client.js';

import { assertCanChangeRole, assertCanChangeStatus, type TargetUser } from './users.rules.js';

const superadmin: AuthUser = { id: 1, login: 'root', role: UserRole.SUPERADMIN };
const admin: AuthUser = { id: 2, login: 'admin', role: UserRole.ADMIN };

const target = (id: number, role: UserRole): TargetUser => ({ id, role });

const forbidden = (message: string): ForbiddenException => new ForbiddenException(message);

describe('assertCanChangeStatus', () => {
    it('forbids changing your own status', () => {
        expect(() => assertCanChangeStatus(admin, target(admin.id, UserRole.ADMIN))).toThrow(
            forbidden(ERROR_MESSAGES.users.ownStatus),
        );
    });

    it('forbids touching the superadmin', () => {
        expect(() => assertCanChangeStatus(admin, target(1, UserRole.SUPERADMIN))).toThrow(
            forbidden(ERROR_MESSAGES.users.superadminStatus),
        );
    });

    it('lets an admin manage only viewers', () => {
        expect(() => assertCanChangeStatus(admin, target(3, UserRole.ADMIN))).toThrow(
            forbidden(ERROR_MESSAGES.users.adminManagesViewersOnly),
        );
        expect(() => assertCanChangeStatus(admin, target(4, UserRole.VIEWER))).not.toThrow();
    });

    it('lets the superadmin manage admins and viewers', () => {
        expect(() => assertCanChangeStatus(superadmin, target(3, UserRole.ADMIN))).not.toThrow();
        expect(() => assertCanChangeStatus(superadmin, target(4, UserRole.VIEWER))).not.toThrow();
    });
});

describe('assertCanChangeRole', () => {
    it('forbids changing your own role', () => {
        expect(() => assertCanChangeRole(superadmin, target(superadmin.id, UserRole.SUPERADMIN))).toThrow(
            forbidden(ERROR_MESSAGES.users.ownRole),
        );
    });

    it('forbids changing the superadmin role', () => {
        expect(() => assertCanChangeRole(superadmin, target(9, UserRole.SUPERADMIN))).toThrow(
            forbidden(ERROR_MESSAGES.users.superadminRole),
        );
    });

    it('allows switching a viewer or an admin', () => {
        expect(() => assertCanChangeRole(superadmin, target(3, UserRole.ADMIN))).not.toThrow();
        expect(() => assertCanChangeRole(superadmin, target(4, UserRole.VIEWER))).not.toThrow();
    });
});
