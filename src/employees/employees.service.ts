import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Paginated } from '@/common/pagination/paginated.js';
import { DICTIONARY, type DictionaryName } from '@/dictionaries/dictionary.constants.js';
import { DictionaryRepository } from '@/dictionaries/dictionary.repository.js';

import type { CreateEmployeeDto } from './dto/create-employee.dto.js';
import type { EmployeesQueryDto } from './dto/employees-query.dto.js';
import type { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { BUSINESS_TIME_ZONE } from './employee.constants.js';
import {
    type EmployeeInput,
    type EmployeeListRecord,
    type EmployeeRecord,
    EmployeeRepository,
    EmployeeVersionConflictError,
} from './employee.repository.js';
import { collectEmployeeErrors, type EmployeeDraft, type FieldErrors, type IsoDate, itemPath } from './employee.rules.js';

type CodeLookup = (id: number) => string | undefined;

const ISO_DATE_LOCALE = 'en-CA';
const todayFormatter = new Intl.DateTimeFormat(ISO_DATE_LOCALE, { timeZone: BUSINESS_TIME_ZONE });
const today = (): IsoDate => todayFormatter.format(new Date());

function toInput(dto: CreateEmployeeDto): EmployeeInput {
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

const isSameDocument = (left: EmployeeInput, right: EmployeeInput): boolean =>
    left.documentTypeId === right.documentTypeId &&
    left.documentNumber === right.documentNumber &&
    left.documentIssueDate === right.documentIssueDate &&
    left.documentExpiryDate === right.documentExpiryDate;

const areAllKnown = (codes: (string | undefined)[]): codes is string[] => codes.every((code) => code !== undefined);

const invalid = (fields: FieldErrors): BadRequestException =>
    new BadRequestException({ message: ERROR_MESSAGES.validation.failed, fields });

@Injectable()
export class EmployeesService {
    constructor(
        private readonly employees: EmployeeRepository,
        private readonly dictionaries: DictionaryRepository,
    ) {}

    async search(query: EmployeesQueryDto): Promise<Paginated<EmployeeListRecord>> {
        const { items, total } = await this.employees.search(query);
        return new Paginated(items, { total, page: query.page, limit: query.limit });
    }

    async findById(id: number): Promise<EmployeeRecord> {
        const employee = await this.employees.findById(id);
        if (!employee) throw new NotFoundException(ERROR_MESSAGES.employees.notFound);
        return employee;
    }

    async create(dto: CreateEmployeeDto): Promise<EmployeeRecord> {
        const input = toInput(dto);
        await this.assertValid(input, true);
        return this.employees.create(input);
    }

    async update(id: number, dto: UpdateEmployeeDto): Promise<EmployeeRecord> {
        const existing = await this.findById(id);
        const input = toInput(dto);
        await this.assertValid(input, !isSameDocument(existing, input));

        try {
            const updated = await this.employees.update(id, dto.version, input);
            if (!updated) throw new NotFoundException(ERROR_MESSAGES.employees.notFound);
            return updated;
        } catch (error: unknown) {
            if (error instanceof EmployeeVersionConflictError) {
                throw new ConflictException(ERROR_MESSAGES.employees.versionConflict);
            }
            throw error;
        }
    }

    async delete(id: number): Promise<void> {
        if (!(await this.employees.delete(id))) throw new NotFoundException(ERROR_MESSAGES.employees.notFound);
    }

    private async assertValid(input: EmployeeInput, isDocumentChanged: boolean): Promise<void> {
        const [countryCode, documentTypeCode, relationCode] = await Promise.all([
            this.codeLookup(DICTIONARY.COUNTRY),
            this.codeLookup(DICTIONARY.DOCUMENT_TYPE),
            this.codeLookup(DICTIONARY.RELATION_TYPE),
        ]);

        const birthCountryCode = countryCode(input.birthCountryId);
        const citizenshipCode = countryCode(input.citizenshipId);
        const documentCode = documentTypeCode(input.documentTypeId);
        const relationCodes = input.relatives.map((relative) => relationCode(relative.relationTypeId));

        if (
            birthCountryCode === undefined ||
            citizenshipCode === undefined ||
            documentCode === undefined ||
            !areAllKnown(relationCodes)
        ) {
            throw invalid({
                ...(birthCountryCode === undefined && { birthCountryId: ERROR_MESSAGES.common.referenceNotFound }),
                ...(citizenshipCode === undefined && { citizenshipId: ERROR_MESSAGES.common.referenceNotFound }),
                ...(documentCode === undefined && { documentTypeId: ERROR_MESSAGES.common.referenceNotFound }),
                ...Object.fromEntries(
                    relationCodes.flatMap((code, index) =>
                        code === undefined
                            ? [[itemPath('relatives', index, 'relationTypeId'), ERROR_MESSAGES.common.referenceNotFound]]
                            : [],
                    ),
                ),
            });
        }

        const draft: EmployeeDraft = {
            ...input,
            birthCountryCode,
            citizenshipCode,
            documentTypeCode: documentCode,
            relatives: input.relatives.map((relative, index) => ({
                relationCode: relationCodes[index],
                birthDate: relative.birthDate,
            })),
        };
        const errors = collectEmployeeErrors(draft, { today: today(), isDocumentChanged });
        if (Object.keys(errors).length > 0) throw invalid(errors);
    }

    private async codeLookup(name: DictionaryName): Promise<CodeLookup> {
        const codes = new Map((await this.dictionaries.findByName(name)).map((entry) => [entry.id, entry.code]));
        return (id) => codes.get(id);
    }
}
