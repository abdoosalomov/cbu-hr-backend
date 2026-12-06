import { Injectable, Logger } from '@nestjs/common';

import { describeError } from '@/common/errors/describe-error.js';
import type { EmployeesQueryDto } from '@/employees/dto/employees-query.dto.js';
import { EMPLOYEE_CACHE } from '@/employees/employee.constants.js';
import { buildEmployeeOrderBy, buildEmployeeWhere } from '@/employees/employee-search.query.js';
import type { Gender, LanguageLevel, MaritalStatus, Prisma } from '@/generated/prisma/client.js';
import { PrismaService } from '@/prisma/prisma.service.js';
import { RedisService } from '@/redis/redis.service.js';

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

const EMPLOYEE_SELECT = {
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

const LIST_SELECT = {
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

const ID_SELECT = { id: true } as const;

type EmployeeRow = Prisma.EmployeeGetPayload<{ select: typeof EMPLOYEE_SELECT }>;
type ListRow = Prisma.EmployeeGetPayload<{ select: typeof LIST_SELECT }>;

export interface EducationInput {
    educationLevelId: number;
    institution: string;
    specialty: string | null;
    startYear: number;
    endYear: number | null;
    diplomaNumber: string | null;
}

export interface WorkHistoryInput {
    organization: string;
    position: string;
    startDate: string;
    endDate: string | null;
}

export interface RelativeInput {
    relationTypeId: number;
    lastName: string;
    firstName: string;
    middleName: string | null;
    birthDate: string;
    workplace: string | null;
    phone: string | null;
}

export interface LanguageInput {
    languageId: number;
    level: LanguageLevel;
}

export interface EmployeeInput {
    lastName: string;
    firstName: string;
    middleName: string | null;
    birthDate: string;
    gender: Gender;
    birthCountryId: number;
    birthDistrictId: number | null;
    birthPlace: string | null;
    nationalityId: number;
    citizenshipId: number;
    maritalStatus: MaritalStatus;
    pinfl: string | null;
    documentTypeId: number;
    documentNumber: string;
    documentIssuedBy: string;
    documentIssueDate: string;
    documentExpiryDate: string;
    phone: string;
    phoneExtra: string | null;
    email: string | null;
    residenceDistrictId: number;
    residenceAddress: string;
    departmentId: number;
    positionId: number;
    employmentTypeId: number;
    hireDate: string;
    educations: EducationInput[];
    workHistory: WorkHistoryInput[];
    relatives: RelativeInput[];
    languages: LanguageInput[];
}

export interface EmployeeRecord extends EmployeeInput {
    id: number;
    personnelNumber: number;
    version: number;
    createdAt: string;
    updatedAt: string;
}

export type EmployeeListRecord = Pick<
    EmployeeRecord,
    | 'id'
    | 'personnelNumber'
    | 'lastName'
    | 'firstName'
    | 'middleName'
    | 'birthDate'
    | 'departmentId'
    | 'positionId'
    | 'phone'
    | 'hireDate'
>;

export class EmployeeVersionConflictError extends Error {}

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);
const toNullableIsoDate = (date: Date | null): string | null => (date === null ? null : toIsoDate(date));
const toDate = (date: string): Date => new Date(date);
const toNullableDate = (date: string | null): Date | null => (date === null ? null : toDate(date));

function toRecord({ employeeWorkHistories, relatives, ...row }: EmployeeRow): EmployeeRecord {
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

const toListRecord = (row: ListRow): EmployeeListRecord => ({
    ...row,
    birthDate: toIsoDate(row.birthDate),
    hireDate: toIsoDate(row.hireDate),
});

function toScalarData({ educations, workHistory, relatives, languages, ...scalars }: EmployeeInput) {
    return {
        ...scalars,
        birthDate: toDate(scalars.birthDate),
        documentIssueDate: toDate(scalars.documentIssueDate),
        documentExpiryDate: toDate(scalars.documentExpiryDate),
        hireDate: toDate(scalars.hireDate),
    } satisfies Prisma.EmployeeUncheckedUpdateManyInput;
}

const toWorkHistoryData = (workHistory: WorkHistoryInput[]) =>
    workHistory.map((work) => ({ ...work, startDate: toDate(work.startDate), endDate: toNullableDate(work.endDate) }));

const toRelativesData = (relatives: RelativeInput[]) =>
    relatives.map((relative) => ({ ...relative, birthDate: toDate(relative.birthDate) }));

const cacheKey = (id: number): string => `${EMPLOYEE_CACHE.KEY_PREFIX}:${id}`;

@Injectable()
export class EmployeeRepository {
    private readonly logger = new Logger(EmployeeRepository.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly redis: RedisService,
    ) {}

    async findById(id: number): Promise<EmployeeRecord | null> {
        const cached = await this.readCache(id);
        if (cached) return cached;

        const row = await this.prisma.employee.findUnique({ where: { id }, select: EMPLOYEE_SELECT });
        if (!row) return null;
        const record = toRecord(row);
        await this.writeCache(record);
        return record;
    }

    async search(query: EmployeesQueryDto): Promise<{ items: EmployeeListRecord[]; total: number }> {
        const where = buildEmployeeWhere(query);
        const [rows, total] = await this.prisma.$transaction([
            this.prisma.employee.findMany({
                where,
                select: LIST_SELECT,
                orderBy: buildEmployeeOrderBy(query),
                skip: (query.page - 1) * query.limit,
                take: query.limit,
            }),
            this.prisma.employee.count({ where }),
        ]);
        return { items: rows.map(toListRecord), total };
    }

    async create(input: EmployeeInput): Promise<EmployeeRecord> {
        const row = await this.prisma.employee.create({
            data: {
                ...toScalarData(input),
                educations: { create: input.educations },
                employeeWorkHistories: { create: toWorkHistoryData(input.workHistory) },
                relatives: { create: toRelativesData(input.relatives) },
                languages: { create: input.languages },
            },
            select: EMPLOYEE_SELECT,
        });
        return toRecord(row);
    }

    async update(id: number, version: number, input: EmployeeInput): Promise<EmployeeRecord | null> {
        const row = await this.prisma.$transaction(async (tx) => {
            const { count } = await tx.employee.updateMany({
                where: { id, version },
                data: { ...toScalarData(input), version: { increment: 1 } },
            });
            if (count === 0) {
                const exists = await tx.employee.findUnique({ where: { id }, select: ID_SELECT });
                if (!exists) return null;
                throw new EmployeeVersionConflictError();
            }

            return tx.employee.update({
                where: { id },
                data: {
                    educations: { deleteMany: {}, create: input.educations },
                    employeeWorkHistories: { deleteMany: {}, create: toWorkHistoryData(input.workHistory) },
                    relatives: { deleteMany: {}, create: toRelativesData(input.relatives) },
                    languages: { deleteMany: {}, create: input.languages },
                },
                select: EMPLOYEE_SELECT,
            });
        });
        if (!row) return null;

        await this.invalidate(id);
        return toRecord(row);
    }

    async delete(id: number): Promise<boolean> {
        const { count } = await this.prisma.employee.deleteMany({ where: { id } });
        if (count > 0) await this.invalidate(id);
        return count > 0;
    }

    private async readCache(id: number): Promise<EmployeeRecord | null> {
        try {
            const value = await this.redis.get(cacheKey(id));
            return value === null ? null : (JSON.parse(value) as EmployeeRecord);
        } catch (error: unknown) {
            this.logger.warn(`Employee cache read skipped: ${describeError(error)}`);
            return null;
        }
    }

    private async writeCache(record: EmployeeRecord): Promise<void> {
        await this.redis
            .set(cacheKey(record.id), JSON.stringify(record), 'EX', EMPLOYEE_CACHE.TTL_SECONDS)
            .catch((error: unknown) => this.logger.warn(`Employee cache write skipped: ${describeError(error)}`));
    }

    private async invalidate(id: number): Promise<void> {
        await this.redis
            .del(cacheKey(id))
            .catch((error: unknown) => this.logger.warn(`Employee cache invalidation failed: ${describeError(error)}`));
    }
}
