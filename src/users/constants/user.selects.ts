import type { Prisma } from '@/generated/prisma/client.js';

export const PUBLIC_USER_SELECT = {
    id: true,
    login: true,
    fullName: true,
    role: true,
    status: true,
    createdAt: true,
} satisfies Prisma.UserSelect;

export const LOGIN_CANDIDATE_SELECT = {
    id: true,
    login: true,
    fullName: true,
    role: true,
    status: true,
    passwordHash: true,
} satisfies Prisma.UserSelect;

export const SESSION_USER_SELECT = { id: true, login: true, role: true, status: true } satisfies Prisma.UserSelect;
