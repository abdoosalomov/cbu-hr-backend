import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { validationFailed } from '@/common/errors/validation-failed.exception.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Paginated } from '@/common/pagination/paginated.js';
import { DICTIONARY, type DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { DictionaryRepository } from '@/dictionaries/dictionary.repository.js';
import type { CreateEmployeeDto } from '@/employees/dto/create-employee.dto.js';
import type { EmployeesQueryDto } from '@/employees/dto/employees-query.dto.js';
import type { UpdateEmployeeDto } from '@/employees/dto/update-employee.dto.js';
import { EmployeeVersionConflictError } from '@/employees/errors/employee-version-conflict.error.js';
import { isSameDocument, toEmployeeInput } from '@/employees/mappers/employee-input.mapper.js';
import { collectEmployeeErrors, type EmployeeDraft, itemPath } from '@/employees/rules/employee.rules.js';
import type { EmployeeInput, EmployeeListRecord, EmployeeRecord } from '@/employees/types/employee.types.js';
import { businessToday } from '@/employees/utils/business-date.js';
import { areAllKnown, type CodeLookup } from '@/employees/utils/code-lookup.js';

import { EmployeeRepository } from './employee.repository.js';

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
        const input = toEmployeeInput(dto);
        await this.assertValid(input, true);
        return this.employees.create(input);
    }

    async update(id: number, dto: UpdateEmployeeDto): Promise<EmployeeRecord> {
        const existing = await this.findById(id);
        const input = toEmployeeInput(dto);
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
            throw validationFailed({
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
        const errors = collectEmployeeErrors(draft, { today: businessToday(), isDocumentChanged });
        if (Object.keys(errors).length > 0) throw validationFailed(errors);
    }

    private async codeLookup(name: DictionaryName): Promise<CodeLookup> {
        const codes = new Map((await this.dictionaries.findByName(name)).map((entry) => [entry.id, entry.code]));
        return (id) => codes.get(id);
    }
}
