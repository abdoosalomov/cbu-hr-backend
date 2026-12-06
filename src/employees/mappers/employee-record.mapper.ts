import type {
    EmployeeInput,
    EmployeeListRecord,
    EmployeeRecord,
    RelativeInput,
    WorkHistoryInput,
} from '@/employees/types/employee.types.js';
import type { Prisma } from '@/generated/prisma/client.js';

const SCALAR_SELECT = {
    lastName: true,
    firstName: true,
    middleName: true,
    birthDate: true,
    gender: true,
    birthCountryId: true,
    birthDistrictId: true,
    birthPlace: true,
    nationalityId: true,
    citizenshipId: true,
    maritalStatus: true,
    pinfl: true,
    documentTypeId: true,
    documentNumber: true,
    documentIssuedBy: true,
    documentIssueDate: true,
    documentExpiryDate: true,
    phone: true,
    phoneExtra: true,
    email: true,
    residenceDistrictId: true,
    residenceAddress: true,
    departmentId: true,
    positionId: true,
    employmentTypeId: true,
    hireDate: true,
} satisfies Prisma.EmployeeSelect;

const BY_ID = { id: 'asc' } as const;

export const EMPLOYEE_SELECT = {
    id: true,
    personnelNumber: true,
    version: true,
    createdAt: true,
    updatedAt: true,
    ...SCALAR_SELECT,
    educations: {
        select: {
            educationLevelId: true,
            institution: true,
            specialty: true,
            startYear: true,
            endYear: true,
            diplomaNumber: true,
        },
        orderBy: BY_ID,
    },
    employeeWorkHistories: { select: { organization: true, position: true, startDate: true, endDate: true }, orderBy: BY_ID },
    relatives: {
        select: {
            relationTypeId: true,
            lastName: true,
            firstName: true,
            middleName: true,
            birthDate: true,
            workplace: true,
            phone: true,
        },
        orderBy: BY_ID,
    },
    languages: { select: { languageId: true, level: true }, orderBy: { languageId: 'asc' } },
} satisfies Prisma.EmployeeSelect;

export const LIST_SELECT = {
    id: true,
    personnelNumber: true,
    lastName: true,
    firstName: true,
    middleName: true,
    birthDate: true,
    departmentId: true,
    positionId: true,
    phone: true,
    hireDate: true,
} satisfies Prisma.EmployeeSelect;

export const ID_SELECT = { id: true } as const;

type EmployeeRow = Prisma.EmployeeGetPayload<{ select: typeof EMPLOYEE_SELECT }>;
type ListRow = Prisma.EmployeeGetPayload<{ select: typeof LIST_SELECT }>;

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);
const toNullableIsoDate = (date: Date | null): string | null => (date === null ? null : toIsoDate(date));
const toDate = (date: string): Date => new Date(date);
const toNullableDate = (date: string | null): Date | null => (date === null ? null : toDate(date));

export function toRecord({ employeeWorkHistories, relatives, ...row }: EmployeeRow): EmployeeRecord {
    return {
        ...row,
        birthDate: toIsoDate(row.birthDate),
        documentIssueDate: toIsoDate(row.documentIssueDate),
        documentExpiryDate: toIsoDate(row.documentExpiryDate),
        hireDate: toIsoDate(row.hireDate),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        workHistory: employeeWorkHistories.map((work) => ({
            ...work,
            startDate: toIsoDate(work.startDate),
            endDate: toNullableIsoDate(work.endDate),
        })),
        relatives: relatives.map((relative) => ({ ...relative, birthDate: toIsoDate(relative.birthDate) })),
    };
}

export const toListRecord = (row: ListRow): EmployeeListRecord => ({
    ...row,
    birthDate: toIsoDate(row.birthDate),
    hireDate: toIsoDate(row.hireDate),
});

export function toScalarData({ educations, workHistory, relatives, languages, ...scalars }: EmployeeInput) {
    return {
        ...scalars,
        birthDate: toDate(scalars.birthDate),
        documentIssueDate: toDate(scalars.documentIssueDate),
        documentExpiryDate: toDate(scalars.documentExpiryDate),
        hireDate: toDate(scalars.hireDate),
    } satisfies Prisma.EmployeeUncheckedUpdateManyInput;
}

export const toWorkHistoryData = (workHistory: WorkHistoryInput[]) =>
    workHistory.map((work) => ({ ...work, startDate: toDate(work.startDate), endDate: toNullableDate(work.endDate) }));

export const toRelativesData = (relatives: RelativeInput[]) =>
    relatives.map((relative) => ({ ...relative, birthDate: toDate(relative.birthDate) }));
