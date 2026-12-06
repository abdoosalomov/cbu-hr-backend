import type { EmployeesQueryDto } from '@/employees/dto/employees-query.dto.js';
import { EMPLOYEE_SORT, type EmployeeSort } from '@/employees/constants/employee.constants.js';
import { LanguageLevel, type Prisma } from '@/generated/prisma/client.js';

const INSENSITIVE = 'insensitive' as const;
const LANGUAGE_LEVELS_ASCENDING: readonly LanguageLevel[] = Object.values(LanguageLevel);

type OrderBy = Prisma.EmployeeOrderByWithRelationInput;

const ORDER_BY: Record<EmployeeSort, (order: Prisma.SortOrder) => OrderBy[]> = {
    [EMPLOYEE_SORT.LAST_NAME]: (order) => [
        { lastName: order },
        { firstName: order },
        { middleName: { sort: order, nulls: 'first' } },
    ],
    [EMPLOYEE_SORT.PERSONNEL_NUMBER]: (order) => [{ personnelNumber: order }],
    [EMPLOYEE_SORT.HIRE_DATE]: (order) => [{ hireDate: order }],
    [EMPLOYEE_SORT.BIRTH_DATE]: (order) => [{ birthDate: order }],
    [EMPLOYEE_SORT.CREATED_AT]: (order) => [{ createdAt: order }],
};

const LIKE_WILDCARDS = /[\\%_]/g;

const escapeLike = (value: string): string => value.replace(LIKE_WILDCARDS, String.raw`\$&`);

const startsWith = (value: string | undefined): Prisma.StringFilter | undefined =>
    value ? { startsWith: escapeLike(value), mode: INSENSITIVE } : undefined;

const contains = (value: string | undefined): Prisma.StringFilter | undefined =>
    value ? { contains: escapeLike(value), mode: INSENSITIVE } : undefined;

const dateRange = (from: string | undefined, to: string | undefined): Prisma.DateTimeFilter | undefined =>
    from || to ? { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) } : undefined;

const levelsFrom = (level: LanguageLevel): LanguageLevel[] =>
    LANGUAGE_LEVELS_ASCENDING.slice(LANGUAGE_LEVELS_ASCENDING.indexOf(level));

function childFilters(query: EmployeesQueryDto): Prisma.EmployeeWhereInput {
    const hasEducation = query.educationLevelId !== undefined || query.institution || query.specialty;
    const hasWork = query.workOrganization || query.workPosition;
    const hasLanguage = query.languageId !== undefined || query.languageLevel;

    return {
        educations: hasEducation
            ? {
                  some: {
                      educationLevelId: query.educationLevelId,
                      institution: contains(query.institution),
                      specialty: contains(query.specialty),
                  },
              }
            : undefined,
        employeeWorkHistories: hasWork
            ? { some: { organization: contains(query.workOrganization), position: contains(query.workPosition) } }
            : undefined,
        languages: hasLanguage
            ? {
                  some: {
                      languageId: query.languageId,
                      level: query.languageLevel ? { in: levelsFrom(query.languageLevel) } : undefined,
                  },
              }
            : undefined,
    };
}

export function buildEmployeeWhere(query: EmployeesQueryDto): Prisma.EmployeeWhereInput {
    return {
        lastName: startsWith(query.lastName),
        firstName: startsWith(query.firstName),
        middleName: startsWith(query.middleName),
        email: startsWith(query.email),
        birthPlace: contains(query.birthPlace),
        documentIssuedBy: contains(query.documentIssuedBy),
        residenceAddress: contains(query.residenceAddress),
        pinfl: query.pinfl,
        documentNumber: query.documentNumber,
        personnelNumber: query.personnelNumber,
        gender: query.gender,
        maritalStatus: query.maritalStatus,
        birthCountryId: query.birthCountryId,
        birthDistrictId: query.birthDistrictId,
        birthDistrict: query.birthRegionId === undefined ? undefined : { regionId: query.birthRegionId },
        nationalityId: query.nationalityId,
        citizenshipId: query.citizenshipId,
        documentTypeId: query.documentTypeId,
        residenceDistrictId: query.residenceDistrictId,
        residenceDistrict: query.residenceRegionId === undefined ? undefined : { regionId: query.residenceRegionId },
        departmentId: query.departmentId,
        positionId: query.positionId,
        employmentTypeId: query.employmentTypeId,
        birthDate: dateRange(query.birthDateFrom, query.birthDateTo),
        hireDate: dateRange(query.hireDateFrom, query.hireDateTo),
        documentIssueDate: dateRange(query.documentIssueDateFrom, query.documentIssueDateTo),
        documentExpiryDate: dateRange(query.documentExpiryDateFrom, query.documentExpiryDateTo),
        ...(query.phone && { OR: [{ phone: query.phone }, { phoneExtra: query.phone }] }),
        ...childFilters(query),
    };
}

export const buildEmployeeOrderBy = ({ sortBy, sortOrder }: EmployeesQueryDto): OrderBy[] => [
    ...ORDER_BY[sortBy](sortOrder),
    { id: sortOrder },
];
