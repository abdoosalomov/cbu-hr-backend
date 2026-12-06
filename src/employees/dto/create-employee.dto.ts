import { IsEmail, IsEnum, IsOptional, Matches, MaxLength } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Trim } from '@/common/validation/trim.decorator.js';
import { Gender, MaritalStatus } from '@/generated/prisma/client.js';

import { EducationDto, LanguageDto, RelativeDto, WorkHistoryDto } from './employee-children.dto.js';
import { IsDictionaryId, IsIsoDate, IsNestedList, IsPersonName, IsText, IsUzPhone } from './employee-validators.js';

export class CreateEmployeeDto {
    @IsPersonName()
    lastName!: string;

    @IsPersonName()
    firstName!: string;

    @IsOptional()
    @IsPersonName()
    middleName?: string | null;

    @IsIsoDate()
    birthDate!: string;

    @IsEnum(Gender, { message: ERROR_MESSAGES.validation.oneOfEnum })
    gender!: Gender;

    @IsDictionaryId()
    birthCountryId!: number;

    @IsOptional()
    @IsDictionaryId()
    birthDistrictId?: number | null;

    @IsOptional()
    @IsText(150)
    birthPlace?: string | null;

    @IsDictionaryId()
    nationalityId!: number;

    @IsDictionaryId()
    citizenshipId!: number;

    @IsEnum(MaritalStatus, { message: ERROR_MESSAGES.validation.oneOfEnum })
    maritalStatus!: MaritalStatus;

    @IsOptional()
    @Matches(/^\d{14}$/, { message: ERROR_MESSAGES.employees.pinflFormat })
    pinfl?: string | null;

    @IsDictionaryId()
    documentTypeId!: number;

    @Trim()
    @Matches(/^[A-Z0-9]{5,20}$/, { message: ERROR_MESSAGES.employees.documentNumberFormat })
    documentNumber!: string;

    @IsText(200)
    documentIssuedBy!: string;

    @IsIsoDate()
    documentIssueDate!: string;

    @IsIsoDate()
    documentExpiryDate!: string;

    @IsUzPhone()
    phone!: string;

    @IsOptional()
    @IsUzPhone()
    phoneExtra?: string | null;

    @IsOptional()
    @Trim()
    @MaxLength(100, { message: ERROR_MESSAGES.validation.maxLength })
    @IsEmail({}, { message: ERROR_MESSAGES.employees.email })
    email?: string | null;

    @IsDictionaryId()
    residenceDistrictId!: number;

    @IsText(255)
    residenceAddress!: string;

    @IsDictionaryId()
    departmentId!: number;

    @IsDictionaryId()
    positionId!: number;

    @IsDictionaryId()
    employmentTypeId!: number;

    @IsIsoDate()
    hireDate!: string;

    @IsNestedList(EducationDto)
    educations!: EducationDto[];

    @IsNestedList(WorkHistoryDto)
    workHistory!: WorkHistoryDto[];

    @IsNestedList(RelativeDto)
    relatives!: RelativeDto[];

    @IsNestedList(LanguageDto)
    languages!: LanguageDto[];
}
