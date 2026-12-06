import { type ValidationError, ValidationTypes } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import { validationExceptionFactory } from './validation-exception.factory.js';

const error = (property: string, constraints?: Record<string, string>, children: ValidationError[] = []): ValidationError => ({
    property,
    constraints,
    children,
});

describe('validationExceptionFactory', () => {
    it('returns 400 with one message per field', () => {
        const exception = validationExceptionFactory([
            error('lastName', { matches: 'Только буквы', isLength: 'От 1 до 50 символов' }),
            error('phone', { matches: 'Формат +998XXXXXXXXX' }),
        ]);
        expect(exception.getResponse()).toEqual({
            message: ERROR_MESSAGES.validation.failed,
            fields: { lastName: 'Только буквы', phone: 'Формат +998XXXXXXXXX' },
        });
    });

    it('builds dotted paths for nested lists', () => {
        const exception = validationExceptionFactory([
            error('educations', undefined, [error('0', undefined, [error('institution', { isLength: 'От 1 до 200 символов' })])]),
        ]);
        expect(exception.getResponse()).toMatchObject({ fields: { 'educations.0.institution': 'От 1 до 200 символов' } });
    });

    it('reports an unexpected property in Russian instead of the class-validator text', () => {
        const exception = validationExceptionFactory([
            error('role', { [ValidationTypes.WHITELIST]: 'property role should not exist' }),
        ]);
        expect(exception.getResponse()).toMatchObject({ fields: { role: ERROR_MESSAGES.validation.unknownField } });
    });
});
