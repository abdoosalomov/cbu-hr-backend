import { HttpStatus } from '@nestjs/common';
import bcrypt from 'bcrypt';

import { AuthController } from '@/auth/auth.controller.js';
import { AuthService } from '@/auth/auth.service.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { HTTP_HEADER } from '@/config/global-constants.js';
import { Prisma, UserRole, UserStatus } from '@/generated/prisma/client.js';
import { PRISMA_ERROR_CODE } from '@/prisma/constants/prisma-error-code.js';
import type { LoginCandidate } from '@/users/types/user.types.js';

import { apiPath, bearer, createIntegrationApp, deletedUser, type IntegrationApp, SESSION_USERS } from './integration-app.js';

const PASSWORD = 'correct-horse-battery';
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

const candidate = (login: string, status: UserStatus): LoginCandidate => ({
    id: 10,
    login,
    fullName: 'Тест Тестов',
    role: UserRole.VIEWER,
    status,
    passwordHash: PASSWORD_HASH,
});

const CANDIDATES: Record<string, LoginCandidate> = {
    active: candidate('active', UserStatus.ACTIVE),
    waiting: candidate('waiting', UserStatus.PENDING),
    banned: candidate('banned', UserStatus.BLOCKED),
};

const users = {
    findLoginCandidate: vi.fn(async (login: string) => CANDIDATES[login] ?? null),
    create: vi.fn(async ({ login }: { login: string }) => ({ id: 42, login })),
    findById: vi.fn(async (id: number) => ({
        id,
        login: 'admin',
        fullName: 'Админ',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00Z'),
    })),
};

let api: IntegrationApp;

beforeAll(async () => {
    api = await createIntegrationApp({ controllers: [AuthController], providers: [AuthService], userRepository: users });
});

afterAll(async () => {
    await api.close();
});

describe('POST /auth/register', () => {
    it('creates an account and stores only a bcrypt hash of the password', async () => {
        const response = await api.http
            .post(apiPath('auth/register'))
            .send({ login: 'new.user', password: 'long-enough', fullName: 'Новый Пользователь' });

        expect(response.status).toBe(HttpStatus.CREATED);
        expect(response.body).toEqual({ data: { id: 42, login: 'new.user' } });
        const [saved] = users.create.mock.lastCall ?? [];
        expect(saved).toMatchObject({ login: 'new.user', fullName: 'Новый Пользователь' });
        expect(JSON.stringify(saved)).not.toContain('long-enough');
    });

    it('rejects a role sent by the client', async () => {
        const response = await api.http
            .post(apiPath('auth/register'))
            .send({ login: 'new.user', password: 'long-enough', fullName: 'Новый', role: UserRole.SUPERADMIN });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toEqual({ role: ERROR_MESSAGES.validation.unknownField });
    });

    it('validates the login format', async () => {
        const response = await api.http
            .post(apiPath('auth/register'))
            .send({ login: 'a', password: 'long-enough', fullName: 'Новый' });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields.login).toBe(ERROR_MESSAGES.validation.loginFormat);
    });

    it('answers 409 with the field when the login is taken', async () => {
        users.create.mockRejectedValueOnce(
            new Prisma.PrismaClientKnownRequestError('unique', {
                code: PRISMA_ERROR_CODE.UNIQUE_VIOLATION,
                clientVersion: 'test',
                meta: { driverAdapterError: { cause: { table: 'users', constraint: { index: 'users_login_key' } } } },
            }),
        );

        const response = await api.http
            .post(apiPath('auth/register'))
            .send({ login: 'taken', password: 'long-enough', fullName: 'Новый' });

        expect(response.status).toBe(HttpStatus.CONFLICT);
        expect(response.body.error).toEqual({
            message: ERROR_MESSAGES.common.alreadyExists,
            fields: { login: ERROR_MESSAGES.common.valueTaken },
        });
    });
});

describe('POST /auth/login', () => {
    it('returns a token for an active account', async () => {
        const response = await api.http.post(apiPath('auth/login')).send({ login: 'active', password: PASSWORD });

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.data).toMatchObject({ token: expect.any(String), user: { login: 'active', role: UserRole.VIEWER } });
        expect(response.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('gives the same 401 for a wrong password and an unknown login', async () => {
        const wrongPassword = await api.http.post(apiPath('auth/login')).send({ login: 'active', password: 'wrong-password' });
        const unknownLogin = await api.http.post(apiPath('auth/login')).send({ login: 'nobody', password: PASSWORD });

        expect([wrongPassword.status, unknownLogin.status]).toEqual([HttpStatus.UNAUTHORIZED, HttpStatus.UNAUTHORIZED]);
        expect(wrongPassword.body).toEqual(unknownLogin.body);
        expect(wrongPassword.body.error.message).toBe(ERROR_MESSAGES.auth.invalidCredentials);
    });

    it('explains a pending or blocked account only after the password is correct', async () => {
        const pending = await api.http.post(apiPath('auth/login')).send({ login: 'waiting', password: PASSWORD });
        const blocked = await api.http.post(apiPath('auth/login')).send({ login: 'banned', password: PASSWORD });
        const blockedWrongPassword = await api.http
            .post(apiPath('auth/login'))
            .send({ login: 'banned', password: 'wrong-password' });

        expect(pending.status).toBe(HttpStatus.FORBIDDEN);
        expect(pending.body.error.message).toBe(ERROR_MESSAGES.auth.pendingApproval);
        expect(blocked.body.error.message).toBe(ERROR_MESSAGES.auth.blocked);
        expect(blockedWrongPassword.status).toBe(HttpStatus.UNAUTHORIZED);
    });
});

describe('GET /auth/me and the global JWT guard', () => {
    it('returns the profile for a valid token', async () => {
        const response = await api.http.get(apiPath('auth/me')).set('Authorization', bearer(api.tokenFor(SESSION_USERS.admin)));

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.data).toMatchObject({ id: SESSION_USERS.admin.id, role: UserRole.ADMIN });
    });

    it('answers 401 without a token and puts a trace id into the header', async () => {
        const response = await api.http.get(apiPath('auth/me'));

        expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
        expect(response.body).toEqual({ error: { message: ERROR_MESSAGES.auth.unauthenticated } });
        expect(response.headers[HTTP_HEADER.REQUEST_ID.toLowerCase()]).toEqual(expect.any(String));
    });

    it('answers 401 for a forged token or a deleted user', async () => {
        const forged = await api.http.get(apiPath('auth/me')).set('Authorization', bearer('not.a.jwt'));
        const deleted = await api.http.get(apiPath('auth/me')).set('Authorization', bearer(api.tokenFor(deletedUser)));

        expect([forged.status, deleted.status]).toEqual([HttpStatus.UNAUTHORIZED, HttpStatus.UNAUTHORIZED]);
        expect(forged.body.error.message).toBe(ERROR_MESSAGES.auth.sessionExpired);
    });

    it('answers 403 when the account was blocked after the token was issued', async () => {
        const response = await api.http.get(apiPath('auth/me')).set('Authorization', bearer(api.tokenFor(SESSION_USERS.blocked)));

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
        expect(response.body.error.message).toBe(ERROR_MESSAGES.auth.inactive);
    });
});
