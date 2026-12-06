import type { CreateEmployeeDto } from '@/employees/dto/create-employee.dto.js';
import type { EmployeeInput } from '@/employees/types/employee.types.js';

export function toEmployeeInput(dto: CreateEmployeeDto): EmployeeInput {
    return {
        lastName: dto.lastName,
        firstName: dto.firstName,
        middleName: dto.middleName ?? null,
        birthDate: dto.birthDate,
        gender: dto.gender,
        birthCountryId: dto.birthCountryId,
        birthDistrictId: dto.birthDistrictId ?? null,
        birthPlace: dto.birthPlace ?? null,
        nationalityId: dto.nationalityId,
        citizenshipId: dto.citizenshipId,
        maritalStatus: dto.maritalStatus,
        pinfl: dto.pinfl ?? null,
        documentTypeId: dto.documentTypeId,
        documentNumber: dto.documentNumber,
        documentIssuedBy: dto.documentIssuedBy,
        documentIssueDate: dto.documentIssueDate,
        documentExpiryDate: dto.documentExpiryDate,
        phone: dto.phone,
        phoneExtra: dto.phoneExtra ?? null,
        email: dto.email ?? null,
        residenceDistrictId: dto.residenceDistrictId,
        residenceAddress: dto.residenceAddress,
        departmentId: dto.departmentId,
        positionId: dto.positionId,
        employmentTypeId: dto.employmentTypeId,
        hireDate: dto.hireDate,
        educations: dto.educations.map((education) => ({
            educationLevelId: education.educationLevelId,
            institution: education.institution,
            specialty: education.specialty ?? null,
            startYear: education.startYear,
            endYear: education.endYear ?? null,
            diplomaNumber: education.diplomaNumber ?? null,
        })),
        workHistory: dto.workHistory.map((work) => ({
            organization: work.organization,
            position: work.position,
            startDate: work.startDate,
            endDate: work.endDate ?? null,
        })),
        relatives: dto.relatives.map((relative) => ({
            relationTypeId: relative.relationTypeId,
            lastName: relative.lastName,
            firstName: relative.firstName,
            middleName: relative.middleName ?? null,
            birthDate: relative.birthDate,
            workplace: relative.workplace ?? null,
            phone: relative.phone ?? null,
        })),
        languages: dto.languages.map((language) => ({ languageId: language.languageId, level: language.level })),
    };
}

export const isSameDocument = (left: EmployeeInput, right: EmployeeInput): boolean =>
    left.documentTypeId === right.documentTypeId &&
    left.documentNumber === right.documentNumber &&
    left.documentIssueDate === right.documentIssueDate &&
    left.documentExpiryDate === right.documentExpiryDate;
