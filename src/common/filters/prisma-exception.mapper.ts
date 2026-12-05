import { ConflictException, type HttpException, NotFoundException } from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client.js';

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
    return COMPOSITE_UNIQUE_FIELDS[index] ?? snakeToCamel(index.slice(table.length + 1, -'_key'.length));
}

export function mapPrismaError(error: unknown): HttpException | undefined {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return undefined;

    switch (error.code) {
        case 'P2002': {
            const violation = readUniqueViolation(error.meta);
            const fields = violation ? { [uniqueField(violation)]: 'already exists' } : undefined;
            return new ConflictException({ message: 'Already exists', fields });
        }
        case 'P2025':
            return new NotFoundException('Not found');
        default:
            return undefined;
    }
}
