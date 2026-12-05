import { BadRequestException } from '@nestjs/common';
import { type ValidationError, ValidationTypes } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

function collectFields(errors: ValidationError[], parent = ''): Record<string, string> {
    return errors.reduce<Record<string, string>>((fields, error) => {
        const path = parent ? `${parent}.${error.property}` : error.property;
        const message = error.constraints?.[ValidationTypes.WHITELIST]
            ? ERROR_MESSAGES.validation.unknownField
            : error.constraints && Object.values(error.constraints)[0];

        return {
            ...fields,
            ...(message ? { [path]: message } : {}),
            ...collectFields(error.children ?? [], path),
        };
    }, {});
}

export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
    return new BadRequestException({ message: ERROR_MESSAGES.validation.failed, fields: collectFields(errors) });
}
