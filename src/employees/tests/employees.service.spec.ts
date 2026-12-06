import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { DICTIONARY, type DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { COUNTRY_CODE, DOCUMENT_TYPE_CODE, RELATION_TYPE_CODE } from '@/dictionaries/constants/system-codes.js';
import type { DictionaryRepository } from '@/dictionaries/dictionary.repository.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';
import { Gender, LanguageLevel, MaritalStatus } from '@/generated/prisma/client.js';

import { EMPLOYEE_SORT, SORT_ORDER } from '@/employees/constants/employee.constants.js';
import type { CreateEmployeeDto } from '@/employees/dto/create-employee.dto.js';
import type { UpdateEmployeeDto } from '@/employees/dto/update-employee.dto.js';
import type { EmployeeRepository } from '@/employees/employee.repository.js';
import { EmployeesService } from '@/employees/employees.service.js';
import { EmployeeVersionConflictError } from '@/employees/errors/employee-version-conflict.error.js';
import type { EmployeeRecord } from '@/employees/types/employee.types.js';

const UZ_ID = 217;
const PASSPORT_ID = 1;
const FATHER_ID = 11;

const DICTIONARIES: Partial<Record<DictionaryName, DictionaryEntry[]>> = {
    [DICTIONARY.COUNTRY]: [{ id: UZ_ID, code: COUNTRY_CODE.UZBEKISTAN, name: 'Узбекистан' }],
    [DICTIONARY.DOCUMENT_TYPE]: [{ id: PASSPORT_ID, code: DOCUMENT_TYPE_CODE.UZ_PASSPORT, name: 'Паспорт' }],
    [DICTIONARY.RELATION_TYPE]: [{ id: FATHER_ID, code: RELATION_TYPE_CODE.FATHER, name: 'Отец' }],
};

const validDto = (overrides: Partial<CreateEmployeeDto> = {}): CreateEmployeeDto => ({
    lastName: 'Каримов',
    firstName: 'Азамат',
    birthDate: '1990-05-15',
    gender: Gender.M,
    birthCountryId: UZ_ID,
    birthDistrictId: 1,
    nationalityId: 1,
    citizenshipId: UZ_ID,
    maritalStatus: MaritalStatus.SINGLE,
    pinfl: '31505901234567',
    documentTypeId: PASSPORT_ID,
    documentNumber: 'AA1234567',
    documentIssuedBy: 'ОВД',
    documentIssueDate: '2020-01-10',
    documentExpiryDate: '2030-01-10',
    phone: '+998901234567',
    residenceDistrictId: 1,
    residenceAddress: 'ул. Навои, 1',
    departmentId: 1,
    positionId: 1,
    employmentTypeId: 1,
    hireDate: '2015-03-01',
    educations: [],
    workHistory: [],
    relatives: [{ relationTypeId: FATHER_ID, lastName: 'Каримов', firstName: 'Рустам', birthDate: '1960-01-01' }],
    languages: [{ languageId: 1, level: LanguageLevel.B2 }],
    ...overrides,
});

const updateDto = (overrides: Partial<CreateEmployeeDto> = {}): UpdateEmployeeDto =>
    Object.assign(validDto(overrides), { version: 3 });

const storedRecord = (overrides: Partial<EmployeeRecord> = {}): EmployeeRecord => ({
    id: 7,
    personnelNumber: 7,
    version: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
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
    documentIssuedBy: 'ОВД',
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
    educations: [],
    workHistory: [],
    relatives: [],
    languages: [],
    ...overrides,
});

function setup() {
    const employees = {
        findById: vi.fn<EmployeeRepository['findById']>(),
        search: vi.fn<EmployeeRepository['search']>(),
        create: vi.fn<EmployeeRepository['create']>(),
        update: vi.fn<EmployeeRepository['update']>(),
        delete: vi.fn<EmployeeRepository['delete']>(),
    };
    const dictionaries = {
        findByName: vi.fn(async (name: DictionaryName) => DICTIONARIES[name] ?? []),
    };
    const service = new EmployeesService(
        employees as unknown as EmployeeRepository,
        dictionaries as unknown as DictionaryRepository,
    );
    return { service, employees };
}

const rejection = async (promise: Promise<unknown>): Promise<unknown> =>
    promise.then(
        () => undefined,
        (error: unknown) => error,
    );

beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-06T10:00:00Z'), toFake: ['Date'] });
});

afterEach(() => {
    vi.useRealTimers();
});

describe('EmployeesService.create', () => {
    it('saves a valid card with missing optional fields stored as null', async () => {
        const { service, employees } = setup();
        employees.create.mockResolvedValue(storedRecord());

        await service.create(validDto());

        expect(employees.create).toHaveBeenCalledWith(
            expect.objectContaining({
                middleName: null,
                birthPlace: null,
                email: null,
                relatives: [expect.objectContaining({ middleName: null, workplace: null, phone: null })],
            }),
        );
    });

    it('reports unknown dictionary values before running the rules', async () => {
        const { service, employees } = setup();

        const error = await rejection(
            service.create(
                validDto({
                    citizenshipId: 999,
                    relatives: [{ relationTypeId: 999, lastName: 'А', firstName: 'Б', birthDate: '1960-01-01' }],
                }),
            ),
        );

        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toEqual({
            message: ERROR_MESSAGES.validation.failed,
            fields: {
                citizenshipId: ERROR_MESSAGES.common.referenceNotFound,
                'relatives.0.relationTypeId': ERROR_MESSAGES.common.referenceNotFound,
            },
        });
        expect(employees.create).not.toHaveBeenCalled();
    });

    it('rejects a card that breaks the business rules', async () => {
        const { service, employees } = setup();

        const error = await rejection(service.create(validDto({ birthDistrictId: null })));

        expect((error as BadRequestException).getResponse()).toMatchObject({
            fields: { birthDistrictId: ERROR_MESSAGES.employees.birthDistrictRequired },
        });
        expect(employees.create).not.toHaveBeenCalled();
    });
});

describe('EmployeesService.update', () => {
    it('keeps an expired document when other fields change', async () => {
        const { service, employees } = setup();
        const expired = { documentIssueDate: '2015-01-10', documentExpiryDate: '2025-01-10' };
        employees.findById.mockResolvedValue(storedRecord(expired));
        employees.update.mockResolvedValue(storedRecord({ ...expired, version: 4 }));

        await service.update(7, updateDto({ ...expired, phone: '+998907778899' }));

        expect(employees.update).toHaveBeenCalledWith(7, 3, expect.objectContaining({ phone: '+998907778899' }));
    });

    it('rejects a newly entered document that has already expired', async () => {
        const { service, employees } = setup();
        employees.findById.mockResolvedValue(storedRecord());

        const error = await rejection(
            service.update(
                7,
                updateDto({ documentNumber: 'AB7654321', documentIssueDate: '2015-01-10', documentExpiryDate: '2025-01-10' }),
            ),
        );

        expect((error as BadRequestException).getResponse()).toMatchObject({
            fields: { documentExpiryDate: ERROR_MESSAGES.employees.documentExpired },
        });
        expect(employees.update).not.toHaveBeenCalled();
    });

    it('answers 409 when someone else saved first', async () => {
        const { service, employees } = setup();
        employees.findById.mockResolvedValue(storedRecord());
        employees.update.mockRejectedValue(new EmployeeVersionConflictError());

        await expect(service.update(7, updateDto())).rejects.toThrow(
            new ConflictException(ERROR_MESSAGES.employees.versionConflict),
        );
    });

    it('answers 404 for a missing card', async () => {
        const { service, employees } = setup();
        employees.findById.mockResolvedValue(null);

        await expect(service.update(7, updateDto())).rejects.toThrow(new NotFoundException(ERROR_MESSAGES.employees.notFound));
    });

    it('answers 404 when the card is deleted between reading and saving', async () => {
        const { service, employees } = setup();
        employees.findById.mockResolvedValue(storedRecord());
        employees.update.mockResolvedValue(null);

        await expect(service.update(7, updateDto())).rejects.toThrow(NotFoundException);
    });
});

describe('EmployeesService read and delete', () => {
    it('answers 404 for a missing card', async () => {
        const { service, employees } = setup();
        employees.findById.mockResolvedValue(null);
        employees.delete.mockResolvedValue(false);

        await expect(service.findById(7)).rejects.toThrow(NotFoundException);
        await expect(service.delete(7)).rejects.toThrow(NotFoundException);
    });

    it('wraps search results into a page', async () => {
        const { service, employees } = setup();
        employees.search.mockResolvedValue({ items: [], total: 41 });

        const page = await service.search({ page: 2, limit: 20, sortBy: EMPLOYEE_SORT.LAST_NAME, sortOrder: SORT_ORDER.ASC });

        expect(page.meta).toEqual({ total: 41, page: 2, limit: 20 });
    });
});
