import { ConflictException, type HttpException, NotFoundException } from '@nestjs/common';

import { Prisma } from '@/generated/prisma/client.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

const PRISMA_ERROR_CODE = { UNIQUE_VIOLATION: 'P2002', RECORD_NOT_FOUND: 'P2025' } as const;
const UNIQUE_INDEX_SUFFIX = '_key';

const COMPOSITE_UNIQUE_FIELDS: Record<string, string> = {
    employee_citizenship_id_document_number_key: 'documentNumber',
    district_region_id_name_key: 'name',
};

interface UniqueViolation {
    table: string;
    index: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const snakeToCamel = (value: string): string => value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());

function readUniqueViolation(meta: unknown): UniqueViolation | undefined {
    if (!isRecord(meta) || !isRecord(meta.driverAdapterError)) return undefined;
    const { cause } = meta.driverAdapterError;
    if (!isRecord(cause) || !isRecord(cause.constraint)) return undefined;

    const { table } = cause;
    const { index } = cause.constraint;
    return typeof table === 'string' && typeof index === 'string' ? { table, index } : undefined;
}

function uniqueField({ table, index }: UniqueViolation): string {
    return COMPOSITE_UNIQUE_FIELDS[index] ?? snakeToCamel(index.slice(table.length + 1, -UNIQUE_INDEX_SUFFIX.length));
}

export function mapPrismaError(error: unknown): HttpException | undefined {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return undefined;

    switch (error.code) {
        case PRISMA_ERROR_CODE.UNIQUE_VIOLATION: {
            const violation = readUniqueViolation(error.meta);
            const fields = violation ? { [uniqueField(violation)]: ERROR_MESSAGES.common.valueTaken } : undefined;
            return new ConflictException({ message: ERROR_MESSAGES.common.alreadyExists, fields });
        }
        case PRISMA_ERROR_CODE.RECORD_NOT_FOUND:
            return new NotFoundException(ERROR_MESSAGES.common.notFound);
        default:
            return undefined;
    }
}
