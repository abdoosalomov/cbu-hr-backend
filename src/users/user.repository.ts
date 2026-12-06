import { Injectable } from '@nestjs/common';

import { type Prisma, type UserRole, UserStatus } from '@/generated/prisma/client.js';
import { PrismaService } from '@/prisma/prisma.service.js';

const PUBLIC_USER_SELECT = {
    id: true,
    login: true,
    fullName: true,
    role: true,
    status: true,
    createdAt: true,
} satisfies Prisma.UserSelect;

const LOGIN_CANDIDATE_SELECT = {
    id: true,
    login: true,
    fullName: true,
    role: true,
    status: true,
    passwordHash: true,
} satisfies Prisma.UserSelect;

const SESSION_USER_SELECT = { id: true, login: true, role: true, status: true } satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof PUBLIC_USER_SELECT }>;
export type LoginCandidate = Prisma.UserGetPayload<{ select: typeof LOGIN_CANDIDATE_SELECT }>;
export type SessionUser = Prisma.UserGetPayload<{ select: typeof SESSION_USER_SELECT }>;

export type UserStatusCounts = Record<UserStatus, number>;

export interface NewUser {
    login: string;
    passwordHash: string;
    fullName: string;
}

export interface UserListFilter {
    status?: UserStatus;
    page: number;
    limit: number;
}

@Injectable()
export class UserRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(user: NewUser): Promise<PublicUser> {
        return this.prisma.user.create({ data: user, select: PUBLIC_USER_SELECT });
    }

    findById(id: number): Promise<PublicUser | null> {
        return this.prisma.user.findUnique({ where: { id }, select: PUBLIC_USER_SELECT });
    }

    findLoginCandidate(login: string): Promise<LoginCandidate | null> {
        return this.prisma.user.findUnique({ where: { login }, select: LOGIN_CANDIDATE_SELECT });
    }

    findSessionUser(id: number): Promise<SessionUser | null> {
        return this.prisma.user.findUnique({ where: { id }, select: SESSION_USER_SELECT });
    }

    async findMany(filter: UserListFilter): Promise<{ items: PublicUser[]; statusCounts: UserStatusCounts }> {
        const [items, groups] = await this.prisma.$transaction([
            this.prisma.user.findMany({
                where: filter.status ? { status: filter.status } : {},
                select: PUBLIC_USER_SELECT,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                skip: (filter.page - 1) * filter.limit,
                take: filter.limit,
            }),
            this.prisma.user.groupBy({ by: ['status'], _count: { _all: true } }),
        ]);

        const countOf = (status: UserStatus): number => groups.find((group) => group.status === status)?._count._all ?? 0;
        const statusCounts = {
            [UserStatus.PENDING]: countOf(UserStatus.PENDING),
            [UserStatus.ACTIVE]: countOf(UserStatus.ACTIVE),
            [UserStatus.BLOCKED]: countOf(UserStatus.BLOCKED),
        } satisfies UserStatusCounts;

        return { items, statusCounts };
    }

    updateStatus(id: number, status: UserStatus): Promise<PublicUser> {
        return this.prisma.user.update({ where: { id }, data: { status }, select: PUBLIC_USER_SELECT });
    }

    updateRole(id: number, role: UserRole): Promise<PublicUser> {
        return this.prisma.user.update({ where: { id }, data: { role }, select: PUBLIC_USER_SELECT });
    }
}
