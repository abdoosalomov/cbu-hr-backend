import { Injectable, NotFoundException } from '@nestjs/common';

import type { AuthUser } from '@/auth/types/auth.types.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Paginated } from '@/common/pagination/paginated.js';
import type { AssignableRole } from './dto/update-user-role.dto.js';
import type { AssignableStatus } from './dto/update-user-status.dto.js';
import type { UsersPageMetaDto } from './dto/users-page-meta.dto.js';
import type { UsersQueryDto } from './dto/users-query.dto.js';
import { assertCanChangeRole, assertCanChangeStatus } from '@/users/rules/users.rules.js';
import type { PublicUser } from '@/users/types/user.types.js';

import { UserRepository } from './user.repository.js';

@Injectable()
export class UsersService {
    constructor(private readonly users: UserRepository) {}

    async findMany(query: UsersQueryDto): Promise<Paginated<PublicUser, UsersPageMetaDto>> {
        const { items, statusCounts } = await this.users.findMany(query);
        const total = query.status
            ? statusCounts[query.status]
            : Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
        return new Paginated(items, { total, page: query.page, limit: query.limit, statusCounts });
    }

    async updateStatus(actor: AuthUser, id: number, status: AssignableStatus): Promise<PublicUser> {
        assertCanChangeStatus(actor, await this.getExisting(id));
        return this.users.updateStatus(id, status);
    }

    async updateRole(actor: AuthUser, id: number, role: AssignableRole): Promise<PublicUser> {
        assertCanChangeRole(actor, await this.getExisting(id));
        return this.users.updateRole(id, role);
    }

    private async getExisting(id: number): Promise<PublicUser> {
        const user = await this.users.findById(id);
        if (!user) throw new NotFoundException(ERROR_MESSAGES.users.notFound);
        return user;
    }
}
