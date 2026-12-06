import type { EmployeesQueryDto } from '@/employees/dto/employees-query.dto.js';
import { EMPLOYEE_SORT, SORT_ORDER } from '@/employees/constants/employee.constants.js';
import { LanguageLevel } from '@/generated/prisma/client.js';

import { buildEmployeeOrderBy, buildEmployeeWhere } from './employee-search.query.js';

const query = (overrides: Partial<EmployeesQueryDto>): EmployeesQueryDto => ({
    page: 1,
    limit: 20,
    sortBy: EMPLOYEE_SORT.LAST_NAME,
    sortOrder: SORT_ORDER.ASC,
    ...overrides,
});

describe('buildEmployeeWhere', () => {
    it('escapes LIKE wildcards so they match literally', () => {
        expect(buildEmployeeWhere(query({ firstName: '50%_a\\b' })).firstName).toEqual({
            startsWith: '50\\%\\_a\\\\b',
            mode: 'insensitive',
        });
    });

    it('matches names by prefix and addresses by substring', () => {
        const where = buildEmployeeWhere(query({ lastName: 'Кар', residenceAddress: 'Навои' }));
        expect(where.lastName).toEqual({ startsWith: 'Кар', mode: 'insensitive' });
        expect(where.residenceAddress).toEqual({ contains: 'Навои', mode: 'insensitive' });
    });

    it('treats the language level as a minimum with NATIVE on top', () => {
        expect(buildEmployeeWhere(query({ languageLevel: LanguageLevel.C1 })).languages).toEqual({
            some: { languageId: undefined, level: { in: [LanguageLevel.C1, LanguageLevel.C2, LanguageLevel.NATIVE] } },
        });
    });

    it('matches a phone against both phone fields', () => {
        expect(buildEmployeeWhere(query({ phone: '+998901234567' })).OR).toEqual([
            { phone: '+998901234567' },
            { phoneExtra: '+998901234567' },
        ]);
    });

    it('adds no child filters when none are requested', () => {
        const where = buildEmployeeWhere(query({}));
        expect([where.educations, where.employeeWorkHistories, where.languages]).toEqual([undefined, undefined, undefined]);
    });
});

describe('buildEmployeeOrderBy', () => {
    it('always ends with id so pages do not shift', () => {
        expect(buildEmployeeOrderBy(query({ sortBy: EMPLOYEE_SORT.HIRE_DATE, sortOrder: SORT_ORDER.DESC }))).toEqual([
            { hireDate: SORT_ORDER.DESC },
            { id: SORT_ORDER.DESC },
        ]);
    });
});
