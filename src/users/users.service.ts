import { Injectable, NotFoundException } from '@nestjs/common';

import type { AuthUser } from '../auth/auth.types.js';
import { Paginated } from '../common/pagination/paginated.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AssignableRole } from './dto/update-user-role.dto.js';
import type { AssignableStatus } from './dto/update-user-status.dto.js';
import type { UserResponseDto } from './dto/user-response.dto.js';
import type { UsersQueryDto } from './dto/users-query.dto.js';
import { assertCanChangeRole, assertCanChangeStatus, type TargetUser } from './users.rules.js';

const USER_SELECT = {
    id: true,
    login: true,
    fullName: true,
    role: true,
    status: true,
    createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) {}

    async findMany(query: UsersQueryDto): Promise<Paginated<UserResponseDto>> {
        const where: Prisma.UserWhereInput = query.status ? { status: query.status } : {};

        const [items, total] = await this.prisma.$transaction([
            this.prisma.user.findMany({
                where,
                select: USER_SELECT,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                skip: (query.page - 1) * query.limit,
                take: query.limit,
            }),
            this.prisma.user.count({ where }),
        ]);

        return new Paginated(items, { total, page: query.page, limit: query.limit });
    }

    async updateStatus(actor: AuthUser, id: number, status: AssignableStatus): Promise<UserResponseDto> {
        assertCanChangeStatus(actor, await this.findTarget(id));
        return this.prisma.user.update({ where: { id }, data: { status }, select: USER_SELECT });
    }

    async updateRole(actor: AuthUser, id: number, role: AssignableRole): Promise<UserResponseDto> {
        assertCanChangeRole(actor, await this.findTarget(id));
        return this.prisma.user.update({ where: { id }, data: { role }, select: USER_SELECT });
    }

    private async findTarget(id: number): Promise<TargetUser> {
        const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
        if (!target) throw new NotFoundException('User not found');
        return target;
    }
}
