import type { INestApplication, Provider, Type } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import type { JwtPayload } from '@/auth/types/auth.types.js';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '@/auth/guards/roles.guard.js';
import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter.js';
import { ResponseEnvelopeInterceptor } from '@/common/interceptors/response-envelope.interceptor.js';
import { configureApp } from '@/config/configure-app.js';
import { API_PREFIX, AUTH_SCHEME } from '@/config/global-constants.js';
import { UserRole, UserStatus } from '@/generated/prisma/client.js';
import type { SessionUser } from '@/users/types/user.types.js';
import { UserRepository } from '@/users/user.repository.js';

const TEST_JWT_SECRET = 'integration-tests-secret-at-least-32-characters';

export const SESSION_USERS = {
    superadmin: { id: 1, login: 'root', role: UserRole.SUPERADMIN, status: UserStatus.ACTIVE },
    admin: { id: 2, login: 'admin', role: UserRole.ADMIN, status: UserStatus.ACTIVE },
    viewer: { id: 3, login: 'viewer', role: UserRole.VIEWER, status: UserStatus.ACTIVE },
    pending: { id: 4, login: 'pending', role: UserRole.VIEWER, status: UserStatus.PENDING },
    blocked: { id: 5, login: 'blocked', role: UserRole.VIEWER, status: UserStatus.BLOCKED },
} as const satisfies Record<string, SessionUser>;

const DELETED_USER_ID = 99;

export interface IntegrationApp {
    http: ReturnType<typeof request>;
    tokenFor(user: SessionUser | { id: typeof DELETED_USER_ID }): string;
    close(): Promise<void>;
}

interface IntegrationAppOptions {
    controllers: Type<unknown>[];
    providers: Provider[];
    userRepository?: Partial<Record<keyof UserRepository, unknown>>;
}

export const apiPath = (path: string): string => `/${API_PREFIX}/${path}`;

export const bearer = (token: string): string => `${AUTH_SCHEME} ${token}`;

export const deletedUser = { id: DELETED_USER_ID } as const;

export async function createIntegrationApp({
    controllers,
    providers,
    userRepository,
}: IntegrationAppOptions): Promise<IntegrationApp> {
    const sessionUsers: SessionUser[] = Object.values(SESSION_USERS);
    const users = {
        findSessionUser: vi.fn(async (id: number) => sessionUsers.find((user) => user.id === id) ?? null),
        ...userRepository,
    };

    const moduleRef = await Test.createTestingModule({
        imports: [JwtModule.register({ secret: TEST_JWT_SECRET })],
        controllers,
        providers: [
            ...providers,
            { provide: UserRepository, useValue: users },
            { provide: APP_GUARD, useClass: JwtAuthGuard },
            { provide: APP_GUARD, useClass: RolesGuard },
            { provide: APP_FILTER, useClass: AllExceptionsFilter },
            { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
        ],
    }).compile();

    const app: INestApplication = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();

    const jwt = app.get(JwtService);
    return {
        http: request(app.getHttpServer()),
        tokenFor: (user) => jwt.sign({ sub: user.id } satisfies JwtPayload),
        close: () => app.close(),
    };
}
