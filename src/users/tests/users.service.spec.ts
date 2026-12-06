import { NotFoundException } from '@nestjs/common';

import type { AuthUser } from '@/auth/types/auth.types.js';
import { UserRole, UserStatus } from '@/generated/prisma/client.js';

import type { UserStatusCounts } from '@/users/types/user.types.js';
import type { UserRepository } from '@/users/user.repository.js';
import { UsersService } from '@/users/users.service.js';

const COUNTS: UserStatusCounts = { PENDING: 2, ACTIVE: 5, BLOCKED: 1 };
const superadmin: AuthUser = { id: 1, login: 'root', role: UserRole.SUPERADMIN };

function setup() {
    const users = {
        findMany: vi.fn<UserRepository['findMany']>(async () => ({ items: [], statusCounts: COUNTS })),
        findById: vi.fn<UserRepository['findById']>(),
        updateStatus: vi.fn<UserRepository['updateStatus']>(),
        updateRole: vi.fn<UserRepository['updateRole']>(),
    };
    return { service: new UsersService(users as unknown as UserRepository), users };
}

describe('UsersService.findMany', () => {
    it('counts all users when no status is selected', async () => {
        const { service } = setup();
        const page = await service.findMany({ page: 1, limit: 20 });
        expect(page.meta).toEqual({ total: 8, page: 1, limit: 20, statusCounts: COUNTS });
    });

    it('takes the total of the selected status from the same counts', async () => {
        const { service } = setup();
        const page = await service.findMany({ page: 1, limit: 20, status: UserStatus.PENDING });
        expect(page.meta.total).toBe(2);
    });
});

describe('UsersService changes', () => {
    it('answers 404 for a missing user', async () => {
        const { service, users } = setup();
        users.findById.mockResolvedValue(null);

        await expect(service.updateStatus(superadmin, 9, UserStatus.ACTIVE)).rejects.toThrow(NotFoundException);
        await expect(service.updateRole(superadmin, 9, UserRole.ADMIN)).rejects.toThrow(NotFoundException);
        expect(users.updateStatus).not.toHaveBeenCalled();
        expect(users.updateRole).not.toHaveBeenCalled();
    });
});
