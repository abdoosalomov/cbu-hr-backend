import type { Gender, LanguageLevel, MaritalStatus } from '@/generated/prisma/client.js';

export interface EducationInput {
    educationLevelId: number;
    institution: string;
    specialty: string | null;
    startYear: number;
    endYear: number | null;
    diplomaNumber: string | null;
}

export interface WorkHistoryInput {
    organization: string;
    position: string;
    startDate: string;
    endDate: string | null;
}

export interface RelativeInput {
    relationTypeId: number;
    lastName: string;
    firstName: string;
    middleName: string | null;
    birthDate: string;
    workplace: string | null;
    phone: string | null;
}

export interface LanguageInput {
    languageId: number;
    level: LanguageLevel;
}

export interface EmployeeInput {
    lastName: string;
    firstName: string;
    middleName: string | null;
    birthDate: string;
    gender: Gender;
    birthCountryId: number;
    birthDistrictId: number | null;
    birthPlace: string | null;
    nationalityId: number;
    citizenshipId: number;
    maritalStatus: MaritalStatus;
    pinfl: string | null;
    documentTypeId: number;
    documentNumber: string;
    documentIssuedBy: string;
    documentIssueDate: string;
    documentExpiryDate: string;
    phone: string;
    phoneExtra: string | null;
    email: string | null;
    residenceDistrictId: number;
    residenceAddress: string;
    departmentId: number;
    positionId: number;
    employmentTypeId: number;
    hireDate: string;
    educations: EducationInput[];
    workHistory: WorkHistoryInput[];
    relatives: RelativeInput[];
    languages: LanguageInput[];
}

export interface EmployeeRecord extends EmployeeInput {
    id: number;
    personnelNumber: number;
    version: number;
    createdAt: string;
    updatedAt: string;
}

export type EmployeeListRecord = Pick<
    EmployeeRecord,
    | 'id'
    | 'personnelNumber'
    | 'lastName'
    | 'firstName'
    | 'middleName'
    | 'birthDate'
    | 'departmentId'
    | 'positionId'
    | 'phone'
    | 'hireDate'
>;
