import { HttpStatus } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { DICTIONARY, type DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { COUNTRY_CODE, DOCUMENT_TYPE_CODE, RELATION_TYPE_CODE } from '@/dictionaries/constants/system-codes.js';
import { DictionaryRepository } from '@/dictionaries/dictionary.repository.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';
import { EMPLOYEE_LIMITS, EMPLOYEE_SORT, SORT_ORDER } from '@/employees/constants/employee.constants.js';
import { EmployeeRepository } from '@/employees/employee.repository.js';
import { EmployeeVersionConflictError } from '@/employees/errors/employee-version-conflict.error.js';
import type { EmployeeInput, EmployeeRecord } from '@/employees/types/employee.types.js';
import { EmployeesController } from '@/employees/employees.controller.js';
import { EmployeesService } from '@/employees/employees.service.js';
import { Gender, LanguageLevel, MaritalStatus, Prisma } from '@/generated/prisma/client.js';
import { PRISMA_ERROR_CODE } from '@/prisma/constants/prisma-error-code.js';

import { apiPath, bearer, createIntegrationApp, type IntegrationApp, SESSION_USERS } from './integration-app.js';

const UZ_ID = 217;
const PASSPORT_ID = 1;
const FATHER_ID = 11;
const EXISTING_ID = 7;
const CURRENT_VERSION = 3;
const DUPLICATE_PINFL = '31505909999999';

const DICTIONARIES: Partial<Record<DictionaryName, DictionaryEntry[]>> = {
    [DICTIONARY.COUNTRY]: [{ id: UZ_ID, code: COUNTRY_CODE.UZBEKISTAN, name: 'Узбекистан' }],
    [DICTIONARY.DOCUMENT_TYPE]: [{ id: PASSPORT_ID, code: DOCUMENT_TYPE_CODE.UZ_PASSPORT, name: 'Паспорт' }],
    [DICTIONARY.RELATION_TYPE]: [{ id: FATHER_ID, code: RELATION_TYPE_CODE.FATHER, name: 'Отец' }],
};

const card = {
    lastName: 'Каримов',
    firstName: 'Азамат',
    middleName: null,
    birthDate: '1990-05-15',
    gender: Gender.M,
    birthCountryId: UZ_ID,
    birthDistrictId: 1,
    birthPlace: null,
    nationalityId: 1,
    citizenshipId: UZ_ID,
    maritalStatus: MaritalStatus.SINGLE,
    pinfl: '31505901234567',
    documentTypeId: PASSPORT_ID,
    documentNumber: 'AA1234567',
    documentIssuedBy: 'ОВД Юнусабадского района',
    documentIssueDate: '2020-01-10',
    documentExpiryDate: '2030-01-10',
    phone: '+998901234567',
    phoneExtra: null,
    email: null,
    residenceDistrictId: 1,
    residenceAddress: 'ул. Навои, 1',
    departmentId: 1,
    positionId: 1,
    employmentTypeId: 1,
    hireDate: '2015-03-01',
    educations: [
        { educationLevelId: 3, institution: 'ТУИТ', specialty: null, startYear: 2007, endYear: 2011, diplomaNumber: null },
    ],
    workHistory: [{ organization: 'АО «Узпромстройбанк»', position: 'Инженер', startDate: '2011-08-01', endDate: '2014-12-31' }],
    relatives: [
        {
            relationTypeId: FATHER_ID,
            lastName: 'Каримов',
            firstName: 'Рустам',
            middleName: null,
            birthDate: '1960-01-01',
            workplace: null,
            phone: null,
        },
    ],
    languages: [{ languageId: 1, level: LanguageLevel.B2 }],
} satisfies EmployeeInput;

const toRecord = (input: EmployeeInput, version: number): EmployeeRecord => ({
    ...input,
    id: EXISTING_ID,
    personnelNumber: EXISTING_ID,
    version,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
});

const uniqueViolation = (index: string): Prisma.PrismaClientKnownRequestError =>
    new Prisma.PrismaClientKnownRequestError('unique', {
        code: PRISMA_ERROR_CODE.UNIQUE_VIOLATION,
        clientVersion: 'test',
        meta: { driverAdapterError: { cause: { table: 'employee', constraint: { index } } } },
    });

const employees = {
    search: vi.fn(async () => ({
        items: [
            {
                id: EXISTING_ID,
                personnelNumber: 7,
                lastName: 'Каримов',
                firstName: 'Азамат',
                middleName: null,
                birthDate: '1990-05-15',
                departmentId: 1,
                positionId: 1,
                phone: '+998901234567',
                hireDate: '2015-03-01',
            },
        ],
        total: 1,
    })),
    findById: vi.fn(async (id: number) => (id === EXISTING_ID ? toRecord(card, CURRENT_VERSION) : null)),
    create: vi.fn(async (input: EmployeeInput) => {
        if (input.pinfl === DUPLICATE_PINFL) throw uniqueViolation('employee_pinfl_key');
        return toRecord(input, 1);
    }),
    update: vi.fn(async (_id: number, version: number, input: EmployeeInput) => {
        if (version !== CURRENT_VERSION) throw new EmployeeVersionConflictError();
        return toRecord(input, CURRENT_VERSION + 1);
    }),
    delete: vi.fn(async (id: number) => id === EXISTING_ID),
};

const dictionaries = { findByName: vi.fn(async (name: DictionaryName) => DICTIONARIES[name] ?? []) };

let api: IntegrationApp;
let asAdmin: string;
let asViewer: string;

beforeAll(async () => {
    vi.useFakeTimers({ now: new Date('2026-12-06T10:00:00Z'), toFake: ['Date'] });
    api = await createIntegrationApp({
        controllers: [EmployeesController],
        providers: [
            EmployeesService,
            { provide: EmployeeRepository, useValue: employees },
            { provide: DictionaryRepository, useValue: dictionaries },
        ],
    });
    asAdmin = bearer(api.tokenFor(SESSION_USERS.admin));
    asViewer = bearer(api.tokenFor(SESSION_USERS.viewer));
});

afterAll(async () => {
    await api.close();
    vi.useRealTimers();
});

describe('GET /employees', () => {
    it('returns a page to any role and converts query strings to typed filters', async () => {
        const response = await api.http
            .get(apiPath('employees'))
            .query({ lastName: 'Кар', departmentId: '2', languageLevel: LanguageLevel.B2, page: '2', limit: '10' })
            .set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.meta).toEqual({ total: 1, page: 2, limit: 10 });
        expect(response.body.data[0]).not.toHaveProperty('pinfl');
        expect(employees.search).toHaveBeenLastCalledWith(
            expect.objectContaining({
                lastName: 'Кар',
                departmentId: 2,
                page: 2,
                limit: 10,
                sortBy: EMPLOYEE_SORT.LAST_NAME,
                sortOrder: SORT_ORDER.ASC,
            }),
        );
    });

    it('rejects an unknown filter, a sort column outside the whitelist and a malformed date', async () => {
        const response = await api.http
            .get(apiPath('employees'))
            .query({ salary: '100', sortBy: 'pinfl', hireDateFrom: '01.01.2020' })
            .set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toEqual({
            salary: ERROR_MESSAGES.validation.unknownField,
            sortBy: expect.any(String),
            hireDateFrom: ERROR_MESSAGES.employees.dateFormat,
        });
    });

    it('requires a token', async () => {
        expect((await api.http.get(apiPath('employees'))).status).toBe(HttpStatus.UNAUTHORIZED);
    });
});

describe('GET /employees/:id', () => {
    it('returns the full card', async () => {
        const response = await api.http.get(apiPath(`employees/${EXISTING_ID}`)).set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.data).toMatchObject({ id: EXISTING_ID, version: CURRENT_VERSION, pinfl: card.pinfl });
        expect(response.body.data.relatives).toHaveLength(1);
    });

    it('answers 400 for a malformed id and 404 for a missing card', async () => {
        const malformed = await api.http.get(apiPath('employees/abc')).set('Authorization', asViewer);
        const missing = await api.http.get(apiPath('employees/999')).set('Authorization', asViewer);

        expect(malformed.status).toBe(HttpStatus.BAD_REQUEST);
        expect(missing.status).toBe(HttpStatus.NOT_FOUND);
        expect(missing.body.error.message).toBe(ERROR_MESSAGES.employees.notFound);
    });
});

describe('POST /employees', () => {
    it('is closed to viewers', async () => {
        const response = await api.http.post(apiPath('employees')).send(card).set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
        expect(employees.create).not.toHaveBeenCalled();
    });

    it('creates a valid card', async () => {
        const response = await api.http.post(apiPath('employees')).send(card).set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.CREATED);
        expect(response.body.data).toMatchObject({ id: EXISTING_ID, version: 1, lastName: card.lastName });
    });

    it('reports format errors with paths inside the child lists', async () => {
        const response = await api.http
            .post(apiPath('employees'))
            .send({
                ...card,
                birthDate: '2023-02-30',
                educations: [{ ...card.educations[0], institution: '' }],
                languages: [{ languageId: 1, level: 'FLUENT' }],
            })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toMatchObject({
            birthDate: ERROR_MESSAGES.employees.dateFormat,
            'educations.0.institution': expect.any(String),
            'languages.0.level': expect.any(String),
        });
    });

    it('limits the size of every child list', async () => {
        const languages = Array.from({ length: EMPLOYEE_LIMITS.MAX_LIST_ITEMS + 1 }, (_, index) => ({
            languageId: index + 1,
            level: LanguageLevel.A1,
        }));

        const response = await api.http
            .post(apiPath('employees'))
            .send({ ...card, languages })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toHaveProperty('languages');
    });

    it('returns the business rule errors of the card', async () => {
        const response = await api.http
            .post(apiPath('employees'))
            .send({ ...card, pinfl: '41505901234567', hireDate: '2005-01-01' })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toMatchObject({
            pinfl: ERROR_MESSAGES.employees.pinflGender,
            hireDate: ERROR_MESSAGES.employees.tooYoungForHire,
        });
    });

    it('answers 409 with the field when the database finds a duplicate', async () => {
        const response = await api.http
            .post(apiPath('employees'))
            .send({ ...card, pinfl: DUPLICATE_PINFL, birthDate: '1990-05-15' })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.CONFLICT);
        expect(response.body.error.fields).toEqual({ pinfl: ERROR_MESSAGES.common.valueTaken });
    });
});

describe('PUT /employees/:id', () => {
    it('saves the card when the version matches', async () => {
        const response = await api.http
            .put(apiPath(`employees/${EXISTING_ID}`))
            .send({ ...card, phone: '+998907778899', version: CURRENT_VERSION })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.OK);
        expect(response.body.data).toMatchObject({ version: CURRENT_VERSION + 1, phone: '+998907778899' });
    });

    it('requires the version', async () => {
        const response = await api.http
            .put(apiPath(`employees/${EXISTING_ID}`))
            .send(card)
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields).toHaveProperty('version');
    });

    it('answers 409 when someone else saved first', async () => {
        const response = await api.http
            .put(apiPath(`employees/${EXISTING_ID}`))
            .send({ ...card, version: CURRENT_VERSION - 1 })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.CONFLICT);
        expect(response.body.error.message).toBe(ERROR_MESSAGES.employees.versionConflict);
    });

    it('answers 404 for a missing card', async () => {
        const response = await api.http
            .put(apiPath('employees/999'))
            .send({ ...card, version: CURRENT_VERSION })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.NOT_FOUND);
    });
});

describe('DELETE /employees/:id', () => {
    it('deletes with 204, answers 404 for a missing card and is closed to viewers', async () => {
        const forbidden = await api.http.delete(apiPath(`employees/${EXISTING_ID}`)).set('Authorization', asViewer);
        const deleted = await api.http.delete(apiPath(`employees/${EXISTING_ID}`)).set('Authorization', asAdmin);
        const missing = await api.http.delete(apiPath('employees/999')).set('Authorization', asAdmin);

        expect([forbidden.status, deleted.status, missing.status]).toEqual([
            HttpStatus.FORBIDDEN,
            HttpStatus.NO_CONTENT,
            HttpStatus.NOT_FOUND,
        ]);
    });
});
