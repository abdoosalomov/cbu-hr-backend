import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { EMPLOYEE_LIMITS } from '@/employees/constants/employee.constants.js';
import { LanguageLevel } from '@/generated/prisma/client.js';

import { IsDictionaryId, IsIsoDate, IsPersonName, IsText, IsUzPhone } from './employee-validators.js';

export class EducationDto {
    @IsDictionaryId()
    educationLevelId!: number;

    @IsText(200)
    institution!: string;

    @IsOptional()
    @IsText(150)
    specialty?: string | null;

    @IsInt({ message: ERROR_MESSAGES.validation.integer })
    @Min(EMPLOYEE_LIMITS.MIN_YEAR, { message: ERROR_MESSAGES.validation.min })
    @Max(EMPLOYEE_LIMITS.MAX_YEAR, { message: ERROR_MESSAGES.validation.max })
    startYear!: number;

    @IsOptional()
    @IsInt({ message: ERROR_MESSAGES.validation.integer })
    @Min(EMPLOYEE_LIMITS.MIN_YEAR, { message: ERROR_MESSAGES.validation.min })
    @Max(EMPLOYEE_LIMITS.MAX_YEAR, { message: ERROR_MESSAGES.validation.max })
    endYear?: number | null;

    @IsOptional()
    @IsText(30)
    diplomaNumber?: string | null;
}

export class WorkHistoryDto {
    @IsText(200)
    organization!: string;

    @IsText(150)
    position!: string;

    @IsIsoDate()
    startDate!: string;

    @IsOptional()
    @IsIsoDate()
    endDate?: string | null;
}

export class RelativeDto {
    @IsDictionaryId()
    relationTypeId!: number;

    @IsPersonName()
    lastName!: string;

    @IsPersonName()
    firstName!: string;

    @IsOptional()
    @IsPersonName()
    middleName?: string | null;

    @IsIsoDate()
    birthDate!: string;

    @IsOptional()
    @IsText(200)
    workplace?: string | null;

    @IsOptional()
    @IsUzPhone()
    phone?: string | null;
}

export class LanguageDto {
    @IsDictionaryId()
    languageId!: number;

    @IsEnum(LanguageLevel, { message: ERROR_MESSAGES.validation.oneOfEnum })
    level!: LanguageLevel;
}
