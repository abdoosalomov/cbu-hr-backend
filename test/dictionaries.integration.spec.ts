import { HttpStatus } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { DictionariesController } from '@/dictionaries/dictionaries.controller.js';
import { DictionariesService } from '@/dictionaries/dictionaries.service.js';
import { DICTIONARY, DICTIONARY_NAMES, type DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { COUNTRY_CODE } from '@/dictionaries/constants/system-codes.js';
import { DictionaryRepository } from '@/dictionaries/dictionary.repository.js';
import { DictionaryEntryInUseError } from '@/dictionaries/errors/dictionary-entry-in-use.error.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';

import { apiPath, bearer, createIntegrationApp, type IntegrationApp, SESSION_USERS } from './integration-app.js';

const UZBEKISTAN: DictionaryEntry = { id: 217, code: COUNTRY_CODE.UZBEKISTAN, name: 'Узбекистан' };
const KAZAKHSTAN: DictionaryEntry = { id: 89, code: 'KZ', name: 'Казахстан' };
const IN_USE: DictionaryEntry = { id: 90, code: 'KG', name: 'Киргизия' };
const COUNTRIES = [UZBEKISTAN, KAZAKHSTAN, IN_USE];

const dictionaries = {
    findAll: vi.fn(async () =>
        Object.fromEntries(DICTIONARY_NAMES.map((name) => [name, name === DICTIONARY.COUNTRY ? COUNTRIES : []])),
    ),
    findByName: vi.fn(async (name: DictionaryName) => (name === DICTIONARY.COUNTRY ? COUNTRIES : [])),
    findById: vi.fn(async (_name: DictionaryName, id: number) => COUNTRIES.find((entry) => entry.id === id) ?? null),
    create: vi.fn(async (_name: DictionaryName, entry: { code: string; name: string }) => ({ id: 500, ...entry })),
    createDistrict: vi.fn(async (entry: { code: string; name: string; regionId: number }) => ({ id: 501, ...entry })),
    update: vi.fn(async (_name: DictionaryName, id: number, changes: { name?: string }) => ({
        ...(COUNTRIES.find((entry) => entry.id === id) ?? KAZAKHSTAN),
        ...changes,
    })),
    delete: vi.fn(async (_name: DictionaryName, id: number) => {
        if (id === IN_USE.id) throw new DictionaryEntryInUseError();
    }),
};

let api: IntegrationApp;
let asAdmin: string;
let asViewer: string;

beforeAll(async () => {
    api = await createIntegrationApp({
        controllers: [DictionariesController],
        providers: [DictionariesService, { provide: DictionaryRepository, useValue: dictionaries }],
    });
    asAdmin = bearer(api.tokenFor(SESSION_USERS.admin));
    asViewer = bearer(api.tokenFor(SESSION_USERS.viewer));
});

afterAll(async () => {
    await api.close();
});

describe('reading dictionaries', () => {
    it('returns all dictionaries with camelCase keys and the system flag to any role', async () => {
        const response = await api.http.get(apiPath('dictionaries')).set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.OK);
        expect(Object.keys(response.body.data)).toEqual(expect.arrayContaining(['documentType', 'employmentType', 'country']));
        expect(response.body.data.country).toEqual([
            { ...UZBEKISTAN, isSystem: true },
            { ...KAZAKHSTAN, isSystem: false },
            { ...IN_USE, isSystem: false },
        ]);
    });

    it('answers 404 for an unknown dictionary name', async () => {
        const response = await api.http.get(apiPath('dictionaries/planets')).set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.NOT_FOUND);
        expect(response.body.error.message).toBe(ERROR_MESSAGES.dictionaries.unknown);
    });
});

describe('changing dictionaries', () => {
    it('is closed to viewers', async () => {
        const response = await api.http
            .post(apiPath('dictionaries/country'))
            .send({ code: 'TJ', name: 'Таджикистан' })
            .set('Authorization', asViewer);

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
    });

    it('lets an admin add a value with a trimmed name', async () => {
        const response = await api.http
            .post(apiPath('dictionaries/country'))
            .send({ code: 'TJ', name: '  Таджикистан  ' })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.CREATED);
        expect(response.body.data).toEqual({ id: 500, code: 'TJ', name: 'Таджикистан', isSystem: false });
    });

    it('validates the code format', async () => {
        const response = await api.http
            .post(apiPath('dictionaries/country'))
            .send({ code: 'код с пробелом', name: 'Страна' })
            .set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(response.body.error.fields.code).toBe(ERROR_MESSAGES.validation.codeFormat);
    });

    it('requires a region for a district and forbids it elsewhere', async () => {
        const district = await api.http
            .post(apiPath('dictionaries/district'))
            .send({ code: 'NEW', name: 'Новый район' })
            .set('Authorization', asAdmin);
        const country = await api.http
            .post(apiPath('dictionaries/country'))
            .send({ code: 'TJ', name: 'Таджикистан', regionId: 14 })
            .set('Authorization', asAdmin);

        expect(district.status).toBe(HttpStatus.BAD_REQUEST);
        expect(district.body.error.fields).toEqual({ regionId: ERROR_MESSAGES.validation.required });
        expect(country.status).toBe(HttpStatus.BAD_REQUEST);
        expect(country.body.error.fields).toEqual({ regionId: ERROR_MESSAGES.validation.unknownField });
    });

    it('protects system values from deletion and from a code change, but allows renaming them', async () => {
        const deletion = await api.http.delete(apiPath(`dictionaries/country/${UZBEKISTAN.id}`)).set('Authorization', asAdmin);
        const codeChange = await api.http
            .patch(apiPath(`dictionaries/country/${UZBEKISTAN.id}`))
            .send({ code: 'UZB' })
            .set('Authorization', asAdmin);
        const rename = await api.http
            .patch(apiPath(`dictionaries/country/${UZBEKISTAN.id}`))
            .send({ name: 'Республика Узбекистан' })
            .set('Authorization', asAdmin);

        expect(deletion.status).toBe(HttpStatus.CONFLICT);
        expect(deletion.body.error.message).toBe(ERROR_MESSAGES.dictionaries.systemEntryDelete);
        expect(codeChange.status).toBe(HttpStatus.CONFLICT);
        expect(codeChange.body.error.message).toBe(ERROR_MESSAGES.dictionaries.systemCodeChange);
        expect(rename.status).toBe(HttpStatus.OK);
        expect(rename.body.data).toMatchObject({ name: 'Республика Узбекистан', isSystem: true });
    });

    it('answers 409 when the value is used by employee cards', async () => {
        const response = await api.http.delete(apiPath(`dictionaries/country/${IN_USE.id}`)).set('Authorization', asAdmin);

        expect(response.status).toBe(HttpStatus.CONFLICT);
        expect(response.body.error.message).toBe(ERROR_MESSAGES.dictionaries.entryInUse);
    });

    it('deletes a free value with 204 and answers 404 for a missing one', async () => {
        const deleted = await api.http.delete(apiPath(`dictionaries/country/${KAZAKHSTAN.id}`)).set('Authorization', asAdmin);
        const missing = await api.http.delete(apiPath('dictionaries/country/12345')).set('Authorization', asAdmin);

        expect(deleted.status).toBe(HttpStatus.NO_CONTENT);
        expect(missing.status).toBe(HttpStatus.NOT_FOUND);
        expect(missing.body.error.message).toBe(ERROR_MESSAGES.dictionaries.entryNotFound);
    });
});
