import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Matches, MaxLength, Min } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { PaginationQueryDto } from '@/common/pagination/pagination-query.dto.js';
import { Trim } from '@/common/validation/trim.decorator.js';
import { EMPLOYEE_SORT, type EmployeeSort, SORT_ORDER, type SortOrder } from '@/employees/constants/employee.constants.js';
import { Gender, LanguageLevel, MaritalStatus } from '@/generated/prisma/client.js';

import { IsIsoDate, IsUzPhone } from './employee-validators.js';

const SEARCH_TEXT_MAX_LENGTH = 100;

const QueryId = (): PropertyDecorator =>
    applyDecorators(
        IsOptional(),
        Type(() => Number),
        IsInt({ message: ERROR_MESSAGES.validation.positiveInteger }),
        Min(1, { message: ERROR_MESSAGES.validation.positiveInteger }),
    );

const QueryText = (): PropertyDecorator =>
    applyDecorators(IsOptional(), Trim(), MaxLength(SEARCH_TEXT_MAX_LENGTH, { message: ERROR_MESSAGES.validation.maxLength }));

const QueryDate = (): PropertyDecorator => applyDecorators(IsOptional(), IsIsoDate());

export class EmployeesQueryDto extends PaginationQueryDto {
    @ApiPropertyOptional({ description: 'Starts with, case-insensitive' })
    @QueryText()
    lastName?: string;

    @ApiPropertyOptional({ description: 'Starts with, case-insensitive' })
    @QueryText()
    firstName?: string;

    @ApiPropertyOptional({ description: 'Starts with, case-insensitive' })
    @QueryText()
    middleName?: string;

    @ApiPropertyOptional({ description: 'Starts with, case-insensitive' })
    @QueryText()
    email?: string;

    @ApiPropertyOptional({ description: 'Contains, case-insensitive' })
    @QueryText()
    birthPlace?: string;

    @ApiPropertyOptional({ description: 'Contains, case-insensitive' })
    @QueryText()
    documentIssuedBy?: string;

    @ApiPropertyOptional({ description: 'Contains, case-insensitive' })
    @QueryText()
    residenceAddress?: string;

    @ApiPropertyOptional({ description: 'Exact match' })
    @IsOptional()
    @Matches(/^\d{14}$/, { message: ERROR_MESSAGES.employees.pinflFormat })
    pinfl?: string;

    @ApiPropertyOptional({ description: 'Exact match' })
    @IsOptional()
    @Trim()
    @Matches(/^[A-Z0-9]{5,20}$/, { message: ERROR_MESSAGES.employees.documentNumberFormat })
    documentNumber?: string;

    @ApiPropertyOptional({ description: 'Exact match against the main or the extra phone' })
    @IsOptional()
    @IsUzPhone()
    phone?: string;

    @ApiPropertyOptional({ description: 'Exact match' })
    @QueryId()
    personnelNumber?: number;

    @IsOptional()
    @IsEnum(Gender, { message: ERROR_MESSAGES.validation.oneOfEnum })
    gender?: Gender;

    @IsOptional()
    @IsEnum(MaritalStatus, { message: ERROR_MESSAGES.validation.oneOfEnum })
    maritalStatus?: MaritalStatus;

    @QueryId()
    birthCountryId?: number;

    @QueryId()
    birthRegionId?: number;

    @QueryId()
    birthDistrictId?: number;

    @QueryId()
    nationalityId?: number;

    @QueryId()
    citizenshipId?: number;

    @QueryId()
    documentTypeId?: number;

    @QueryId()
    residenceRegionId?: number;

    @QueryId()
    residenceDistrictId?: number;

    @QueryId()
    departmentId?: number;

    @QueryId()
    positionId?: number;

    @QueryId()
    employmentTypeId?: number;

    @QueryDate()
    birthDateFrom?: string;

    @QueryDate()
    birthDateTo?: string;

    @QueryDate()
    hireDateFrom?: string;

    @QueryDate()
    hireDateTo?: string;

    @QueryDate()
    documentIssueDateFrom?: string;

    @QueryDate()
    documentIssueDateTo?: string;

    @QueryDate()
    documentExpiryDateFrom?: string;

    @QueryDate()
    documentExpiryDateTo?: string;

    @QueryId()
    educationLevelId?: number;

    @ApiPropertyOptional({ description: 'Contains, case-insensitive' })
    @QueryText()
    institution?: string;

    @ApiPropertyOptional({ description: 'Contains, case-insensitive' })
    @QueryText()
    specialty?: string;

    @ApiPropertyOptional({ description: 'Previous organization, contains, case-insensitive' })
    @QueryText()
    workOrganization?: string;

    @ApiPropertyOptional({ description: 'Position at a previous organization, contains, case-insensitive' })
    @QueryText()
    workPosition?: string;

    @QueryId()
    languageId?: number;

    @ApiPropertyOptional({ enum: LanguageLevel, description: 'This level or higher; NATIVE is the highest' })
    @IsOptional()
    @IsEnum(LanguageLevel, { message: ERROR_MESSAGES.validation.oneOfEnum })
    languageLevel?: LanguageLevel;

    @ApiPropertyOptional({ enum: Object.values(EMPLOYEE_SORT), default: EMPLOYEE_SORT.LAST_NAME })
    @IsOptional()
    @IsIn(Object.values(EMPLOYEE_SORT), { message: ERROR_MESSAGES.validation.oneOf })
    sortBy: EmployeeSort = EMPLOYEE_SORT.LAST_NAME;

    @ApiPropertyOptional({ enum: Object.values(SORT_ORDER), default: SORT_ORDER.ASC })
    @IsOptional()
    @IsIn(Object.values(SORT_ORDER), { message: ERROR_MESSAGES.validation.oneOf })
    sortOrder: SortOrder = SORT_ORDER.ASC;
}
