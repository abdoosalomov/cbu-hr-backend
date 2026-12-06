import { BadRequestException, ConflictException, type HttpException, NotFoundException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Prisma } from '@/generated/prisma/client.js';
import { PRISMA_ERROR_CODE } from '@/prisma/constants/prisma-error-code.js';

const UNIQUE_INDEX_SUFFIX = '_key';

const COMPOSITE_UNIQUE_FIELDS: Record<string, string> = {
    employee_citizenship_id_document_number_key: 'documentNumber',
    district_region_id_name_key: 'name',
};

const FOREIGN_KEY_FIELDS: Record<string, string> = {
    district_region_id_fkey: 'regionId',
    employee_birth_country_id_fkey: 'birthCountryId',
    employee_citizenship_id_fkey: 'citizenshipId',
    employee_birth_district_id_fkey: 'birthDistrictId',
    employee_residence_district_id_fkey: 'residenceDistrictId',
    employee_nationality_id_fkey: 'nationalityId',
    employee_document_type_id_fkey: 'documentTypeId',
    employee_department_id_fkey: 'departmentId',
    employee_position_id_fkey: 'positionId',
    employee_employment_type_id_fkey: 'employmentTypeId',
    employee_education_education_level_id_fkey: 'educationLevelId',
    employee_relative_relation_type_id_fkey: 'relationTypeId',
    employee_language_language_id_fkey: 'languageId',
};

interface ViolatedConstraint {
    table?: string;
    index?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const asString = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

const snakeToCamel = (value: string): string => value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());

function readViolatedConstraint(meta: unknown): ViolatedConstraint {
    if (!isRecord(meta) || !isRecord(meta.driverAdapterError)) return {};
    const { cause } = meta.driverAdapterError;
    if (!isRecord(cause)) return {};
    return {
        table: asString(cause.table),
        index: isRecord(cause.constraint) ? asString(cause.constraint.index) : undefined,
    };
}

function uniqueField({ table, index }: ViolatedConstraint): string | undefined {
    if (!index) return undefined;
    if (COMPOSITE_UNIQUE_FIELDS[index]) return COMPOSITE_UNIQUE_FIELDS[index];
    return table ? snakeToCamel(index.slice(table.length + 1, -UNIQUE_INDEX_SUFFIX.length)) : undefined;
}

const withField = (field: string | undefined, message: string): Record<string, string> | undefined =>
    field ? { [field]: message } : undefined;

export function mapPrismaError(error: unknown): HttpException | undefined {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return undefined;

    const constraint = readViolatedConstraint(error.meta);

    switch (error.code) {
        case PRISMA_ERROR_CODE.UNIQUE_VIOLATION:
            return new ConflictException({
                message: ERROR_MESSAGES.common.alreadyExists,
                fields: withField(uniqueField(constraint), ERROR_MESSAGES.common.valueTaken),
            });
        case PRISMA_ERROR_CODE.FOREIGN_KEY_VIOLATION:
            return new BadRequestException({
                message: ERROR_MESSAGES.common.invalidReference,
                fields: withField(
                    constraint.index && FOREIGN_KEY_FIELDS[constraint.index],
                    ERROR_MESSAGES.common.referenceNotFound,
                ),
            });
        case PRISMA_ERROR_CODE.RECORD_NOT_FOUND:
            return new NotFoundException(ERROR_MESSAGES.common.notFound);
        default:
            return undefined;
    }
}
