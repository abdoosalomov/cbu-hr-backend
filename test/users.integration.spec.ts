import { HttpStatus } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { UserRole, UserStatus } from '@/generated/prisma/client.js';
import type { PublicUser } from '@/users/types/user.types.js';
import { UsersController } from '@/users/users.controller.js';
import { UsersService } from '@/users/users.service.js';

import { apiPath, bearer, createIntegrationApp, type IntegrationApp, SESSION_USERS } from './integration-app.js';

const publicUser = (id: number, role: UserRole, status: UserStatus = UserStatus.ACTIVE): PublicUser => ({
    id,
    login: `user${id}`,
    fullName: 'Тест Тестов',
    role,
    status,
    createdAt: new Date('2026-01-01T00:00:00Z'),
});

const TARGETS: Record<number, PublicUser> = {
    [SESSION_USERS.superadmin.id]: publicUser(SESSION_USERS.superadmin.id, UserRole.SUPERADMIN),
    [SESSION_USERS.admin.id]: publicUser(SESSION_USERS.admin.id, UserRole.ADMIN),
    20: publicUser(20, UserRole.VIEWER, UserStatus.PENDING),
    21: publicUser(21, UserRole.ADMIN),
};

const users = {
    findMany: vi.fn(async () => ({ items: [TARGETS[20]], statusCounts: { PENDING: 1, ACTIVE: 3, BLOCKED: 0 } })),
    findById: vi.fn(async (id: number) => TARGETS[id] ?? null),
    updateStatus: vi.fn(async (id: number, status: UserStatus) => ({ ...TARGETS[id], status })),
    updateRole: vi.fn(async (id: number, role: UserRole) => ({ ...TARGETS[id], role })),
};

let api: IntegrationApp;
let asSuperadmin: string;
let asAdmin: string;
let asViewer: string;

beforeAll(async () => {
    api = await createIntegrationApp({ controllers: [UsersController], providers: [UsersService], userRepository: users });
    asSuperadmin = bearer(api.tokenFor(SESSION_USERS.superadmin));
    asAdmin = bearer(api.tokenFor(SESSION_USERS.admin));
    asViewer = bearer(api.tokenFor(SESSION_USERS.viewer));
});

afterAll(async () => {
    await api.close();
});

describe('GET /users', () => {
    it('is closed to viewers', async () => {
        const response = await api.http.get(apiPath('users')).set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
        expect(response.body.error.message).toBe(ERROR_MESSAGES.auth.forbidden);
    });

    it('returns a page with per-status counts for admins', async () => {
        const response = await api.http.get(apiPath('users')).query({ status: UserStatus.PENDING }).set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.meta).toEqual({ total: 1, page: 1, limit: 20, statusCounts: { PENDING: 1, ACTIVE: 3, BLOCKED: 0 } });
        expect(response.body.data).toHaveLength(1);
        expect(response.body.data[0]).not.toHaveProperty('passwordHash');
    });

    it('validates the status filter and the page size', async () => {
        const response = await api.http
            .get(apiPath('users'))
            .query({ status: 'DELETED', limit: 1000 })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toEqual({
            status: expect.any(String),
            limit: ERROR_MESSAGES.validation.max.replace('$constraint1', '100'),
        });
    });
});

describe('PATCH /users/:id/status', () => {
    it('lets an admin approve a viewer', async () => {
        const response = await api.http
            .patch(apiPath('users/20/status'))
            .send({ status: UserStatus.ACTIVE })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.data).toMatchObject({ id: 20, status: UserStatus.ACTIVE });
    });

    it('does not let an admin block another admin', async () => {
        const response = await api.http
            .patch(apiPath('users/21/status'))
            .send({ status: UserStatus.BLOCKED })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
        expect(response.body.error.message).toBe(ERROR_MESSAGES.users.adminManagesViewersOnly);
    });

    it('does not accept PENDING as a new status', async () => {
        const response = await api.http
            .patch(apiPath('users/20/status'))
            .send({ status: UserStatus.PENDING })
            .set('Authorization', asSuperadmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toHaveProperty('status');
    });

    it('answers 400 for a malformed id and 404 for a missing user', async () => {
        const malformed = await api.http
            .patch(apiPath('users/abc/status'))
            .send({ status: UserStatus.ACTIVE })
            .set('Authorization', asAdmin);
        const missing = await api.http
            .patch(apiPath('users/777/status'))
            .send({ status: UserStatus.ACTIVE })
            .set('Authorization', asAdmin);

        expect(malformed.status).toBe(HttpStatus.BAD_REQUEST);
        expect(malformed.body.error.message).toBe(ERROR_MESSAGES.common.invalidId);
        expect(missing.status).toBe(HttpStatus.NOT_FOUND);
    });
});

describe('PATCH /users/:id/role', () => {
    it('is available only to the superadmin', async () => {
        const response = await api.http
            .patch(apiPath('users/20/role'))
            .send({ role: UserRole.ADMIN })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
    });

    it('lets the superadmin promote a viewer', async () => {
        const response = await api.http
            .patch(apiPath('users/20/role'))
            .send({ role: UserRole.ADMIN })
            .set('Authorization', asSuperadmin);

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.data.role).toBe(UserRole.ADMIN);
    });

    it('cannot assign SUPERADMIN or change your own role', async () => {
        const toSuperadmin = await api.http
            .patch(apiPath('users/20/role'))
            .send({ role: UserRole.SUPERADMIN })
            .set('Authorization', asSuperadmin);
        const ownRole = await api.http
            .patch(apiPath(`users/${SESSION_USERS.superadmin.id}/role`))
            .send({ role: UserRole.VIEWER })
            .set('Authorization', asSuperadmin);

        expect(toSuperadmin.status).toBe(HttpStatus.BAD_REQUEST);
        expect(ownRole.status).toBe(HttpStatus.FORBIDDEN);
        expect(ownRole.body.error.message).toBe(ERROR_MESSAGES.users.ownRole);
    });
});
