import type { Prisma, UserStatus } from '@/generated/prisma/client.js';
import type {
    LOGIN_CANDIDATE_SELECT,
    PUBLIC_USER_SELECT,
    SESSION_USER_SELECT,
} from '@/users/constants/user.selects.js';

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
