import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

function collectFields(errors: ValidationError[], parent = ''): Record<string, string> {
    return errors.reduce<Record<string, string>>((fields, error) => {
        const path = parent ? `${parent}.${error.property}` : error.property;
        const message = error.constraints ? Object.values(error.constraints)[0] : undefined;

        return {
            ...fields,
            ...(message ? { [path]: message } : {}),
            ...collectFields(error.children ?? [], path),
        };
    }, {});
}

export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
    return new BadRequestException({ message: 'Validation failed', fields: collectFields(errors) });
}
