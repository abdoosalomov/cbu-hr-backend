import { applyDecorators, type Type as ClassType } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsISO8601, Length, Matches, Min, ValidateNested } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Trim } from '@/common/validation/trim.decorator.js';
import { EMPLOYEE_LIMITS } from '@/employees/constants/employee.constants.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PERSON_NAME = /^\p{L}[\p{L} 'ʻʼ’-]*$/u;
const UZ_PHONE = /^\+998\d{9}$/;

export const IsDictionaryId = (): PropertyDecorator =>
    applyDecorators(
        IsInt({ message: ERROR_MESSAGES.validation.positiveInteger }),
        Min(1, { message: ERROR_MESSAGES.validation.positiveInteger }),
    );

export const IsIsoDate = (): PropertyDecorator =>
    applyDecorators(
        Matches(ISO_DATE, { message: ERROR_MESSAGES.employees.dateFormat }),
        IsISO8601({ strict: true }, { message: ERROR_MESSAGES.employees.dateFormat }),
    );

export const IsPersonName = (): PropertyDecorator =>
    applyDecorators(
        Trim(),
        Length(1, EMPLOYEE_LIMITS.NAME_MAX_LENGTH, { message: ERROR_MESSAGES.validation.lengthRange }),
        Matches(PERSON_NAME, { message: ERROR_MESSAGES.employees.nameFormat }),
    );

export const IsText = (maxLength: number): PropertyDecorator =>
    applyDecorators(Trim(), Length(1, maxLength, { message: ERROR_MESSAGES.validation.lengthRange }));

export const IsUzPhone = (): PropertyDecorator => Matches(UZ_PHONE, { message: ERROR_MESSAGES.employees.phoneFormat });

export const IsNestedList = (itemType: ClassType<unknown>): PropertyDecorator =>
    applyDecorators(
        IsArray({ message: ERROR_MESSAGES.validation.array }),
        ArrayMaxSize(EMPLOYEE_LIMITS.MAX_LIST_ITEMS, { message: ERROR_MESSAGES.validation.arrayMaxSize }),
        ValidateNested({ each: true, message: ERROR_MESSAGES.validation.nestedObject }),
        Type(() => itemType),
    );
