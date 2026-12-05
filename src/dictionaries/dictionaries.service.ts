import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import { assertCanChangeCode, assertCanDelete, assertNoRegionId, requireRegionId } from './dictionaries.rules.js';
import { DICTIONARY, type DictionaryName } from './dictionary.constants.js';
import { type DictionaryEntry, DictionaryEntryInUseError, DictionaryRepository } from './dictionary.repository.js';
import type { CreateDictionaryEntryDto } from './dto/create-dictionary-entry.dto.js';
import type { DictionariesDto } from './dto/dictionaries.dto.js';
import type { UpdateDictionaryEntryDto } from './dto/update-dictionary-entry.dto.js';

@Injectable()
export class DictionariesService {
    constructor(private readonly dictionaries: DictionaryRepository) {}

    async findAll(): Promise<DictionariesDto> {
        const all = await this.dictionaries.findAll();
        return {
            nationality: all[DICTIONARY.NATIONALITY],
            country: all[DICTIONARY.COUNTRY],
            region: all[DICTIONARY.REGION],
            district: all[DICTIONARY.DISTRICT],
            documentType: all[DICTIONARY.DOCUMENT_TYPE],
            department: all[DICTIONARY.DEPARTMENT],
            position: all[DICTIONARY.POSITION],
            employmentType: all[DICTIONARY.EMPLOYMENT_TYPE],
            educationLevel: all[DICTIONARY.EDUCATION_LEVEL],
            relationType: all[DICTIONARY.RELATION_TYPE],
            language: all[DICTIONARY.LANGUAGE],
        };
    }

    findByName(name: DictionaryName): Promise<DictionaryEntry[]> {
        return this.dictionaries.findByName(name);
    }

    create(name: DictionaryName, dto: CreateDictionaryEntryDto): Promise<DictionaryEntry> {
        if (name === DICTIONARY.DISTRICT) {
            return this.dictionaries.createDistrict({ code: dto.code, name: dto.name, regionId: requireRegionId(dto.regionId) });
        }
        assertNoRegionId(dto.regionId);
        return this.dictionaries.create(name, { code: dto.code, name: dto.name });
    }

    async update(name: DictionaryName, id: number, dto: UpdateDictionaryEntryDto): Promise<DictionaryEntry> {
        const entry = await this.getExisting(name, id);
        if (name !== DICTIONARY.DISTRICT) assertNoRegionId(dto.regionId);
        assertCanChangeCode(name, entry, dto.code);
        return this.dictionaries.update(name, id, dto);
    }

    async delete(name: DictionaryName, id: number): Promise<void> {
        assertCanDelete(name, await this.getExisting(name, id));
        try {
            await this.dictionaries.delete(name, id);
        } catch (error: unknown) {
            if (error instanceof DictionaryEntryInUseError) {
                throw new ConflictException(ERROR_MESSAGES.dictionaries.entryInUse);
            }
            throw error;
        }
    }

    private async getExisting(name: DictionaryName, id: number): Promise<DictionaryEntry> {
        const entry = await this.dictionaries.findById(name, id);
        if (!entry) throw new NotFoundException(ERROR_MESSAGES.dictionaries.entryNotFound);
        return entry;
    }
}
