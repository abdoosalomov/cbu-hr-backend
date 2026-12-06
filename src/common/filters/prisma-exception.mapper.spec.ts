import { BadRequestException, ConflictException, HttpStatus, NotFoundException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Prisma } from '@/generated/prisma/client.js';
import { PRISMA_ERROR_CODE } from '@/prisma/constants/prisma-error-code.js';

import { mapPrismaError } from './prisma-exception.mapper.js';

const prismaError = (code: string, cause?: { table?: string; index?: string }): Prisma.PrismaClientKnownRequestError =>
    new Prisma.PrismaClientKnownRequestError('database error', {
        code,
        clientVersion: 'test',
        meta: cause ? { driverAdapterError: { cause: { table: cause.table, constraint: { index: cause.index } } } } : undefined,
    });

describe('mapPrismaError', () => {
    it('maps a unique violation to 409 with the field taken from the index name', () => {
        const mapped = mapPrismaError(
            prismaError(PRISMA_ERROR_CODE.UNIQUE_VIOLATION, { table: 'employee', index: 'employee_pinfl_key' }),
        );
        expect(mapped).toBeInstanceOf(ConflictException);
        expect(mapped?.getResponse()).toEqual({
            message: ERROR_MESSAGES.common.alreadyExists,
            fields: { pinfl: ERROR_MESSAGES.common.valueTaken },
        });
    });

    it('converts a snake_case column to the camelCase field', () => {
        const mapped = mapPrismaError(
            prismaError(PRISMA_ERROR_CODE.UNIQUE_VIOLATION, { table: 'employee', index: 'employee_personnel_number_key' }),
        );
        expect(mapped?.getResponse()).toMatchObject({ fields: { personnelNumber: ERROR_MESSAGES.common.valueTaken } });
    });

    it('maps a composite unique index to its known field', () => {
        const mapped = mapPrismaError(
            prismaError(PRISMA_ERROR_CODE.UNIQUE_VIOLATION, {
                table: 'employee',
                index: 'employee_citizenship_id_document_number_key',
            }),
        );
        expect(mapped?.getResponse()).toMatchObject({ fields: { documentNumber: ERROR_MESSAGES.common.valueTaken } });
    });

    it('answers 409 without fields when the index is unknown', () => {
        expect(mapPrismaError(prismaError(PRISMA_ERROR_CODE.UNIQUE_VIOLATION))?.getResponse()).toEqual({
            message: ERROR_MESSAGES.common.alreadyExists,
            fields: undefined,
        });
    });

    it('maps a foreign key violation to 400 with the dictionary field', () => {
        const mapped = mapPrismaError(
            prismaError(PRISMA_ERROR_CODE.FOREIGN_KEY_VIOLATION, { index: 'employee_department_id_fkey' }),
        );
        expect(mapped).toBeInstanceOf(BadRequestException);
        expect(mapped?.getResponse()).toEqual({
            message: ERROR_MESSAGES.common.invalidReference,
            fields: { departmentId: ERROR_MESSAGES.common.referenceNotFound },
        });
    });

    it('maps a missing record to 404', () => {
        const mapped = mapPrismaError(prismaError(PRISMA_ERROR_CODE.RECORD_NOT_FOUND));
        expect(mapped).toBeInstanceOf(NotFoundException);
        expect(mapped?.getStatus()).toBe(HttpStatus.NOT_FOUND);
    });

    it('leaves other Prisma codes and non-Prisma errors to the generic 500 handler', () => {
        expect(mapPrismaError(prismaError('P2034'))).toBeUndefined();
        expect(mapPrismaError(new Error('boom'))).toBeUndefined();
    });
});
