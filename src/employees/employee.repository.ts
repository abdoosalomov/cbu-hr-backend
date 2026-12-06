import { Injectable, Logger } from '@nestjs/common';

import { describeError } from '@/common/errors/describe-error.js';
import { EMPLOYEE_CACHE, employeeCacheKey } from '@/employees/constants/employee.constants.js';
import type { EmployeesQueryDto } from '@/employees/dto/employees-query.dto.js';
import { EmployeeVersionConflictError } from '@/employees/errors/employee-version-conflict.error.js';
import {
    EMPLOYEE_SELECT,
    ID_SELECT,
    LIST_SELECT,
    toListRecord,
    toRecord,
    toRelativesData,
    toScalarData,
    toWorkHistoryData,
} from '@/employees/mappers/employee-record.mapper.js';
import { buildEmployeeOrderBy, buildEmployeeWhere } from '@/employees/search/employee-search.query.js';
import type { EmployeeInput, EmployeeListRecord, EmployeeRecord } from '@/employees/types/employee.types.js';
import { PrismaService } from '@/prisma/prisma.service.js';
import { RedisService } from '@/redis/redis.service.js';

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
            const value = await this.redis.get(employeeCacheKey(id));
            return value === null ? null : (JSON.parse(value) as EmployeeRecord);
        } catch (error: unknown) {
            this.logger.warn(`Employee cache read skipped: ${describeError(error)}`);
            return null;
        }
    }

    private async writeCache(record: EmployeeRecord): Promise<void> {
        await this.redis
            .set(employeeCacheKey(record.id), JSON.stringify(record), 'EX', EMPLOYEE_CACHE.TTL_SECONDS)
            .catch((error: unknown) => this.logger.warn(`Employee cache write skipped: ${describeError(error)}`));
    }

    private async invalidate(id: number): Promise<void> {
        await this.redis
            .del(employeeCacheKey(id))
            .catch((error: unknown) => this.logger.warn(`Employee cache invalidation failed: ${describeError(error)}`));
    }
}
