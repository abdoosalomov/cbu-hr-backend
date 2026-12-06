import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import { DICTIONARY, type DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { DictionaryEntryInUseError } from '@/dictionaries/errors/dictionary-entry-in-use.error.js';
import { toDictionaryEntryDto as toDto } from '@/dictionaries/mappers/dictionary-entry.mapper.js';
import {
    assertCanChangeCode,
    assertCanDelete,
    assertNoRegionId,
    requireRegionId,
} from '@/dictionaries/rules/dictionaries.rules.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';

import { DictionaryRepository } from './dictionary.repository.js';
import type { CreateDictionaryEntryDto } from './dto/create-dictionary-entry.dto.js';
import type { DictionariesDto } from './dto/dictionaries.dto.js';
import type { DictionaryEntryDto } from './dto/dictionary-entry.dto.js';
import type { UpdateDictionaryEntryDto } from './dto/update-dictionary-entry.dto.js';

@Injectable()
export class DictionariesService {
    constructor(private readonly dictionaries: DictionaryRepository) {}

    async findAll(): Promise<DictionariesDto> {
        const all = await this.dictionaries.findAll();
        const entries = (name: DictionaryName): DictionaryEntryDto[] => all[name].map((entry) => toDto(name, entry));
        return {
            nationality: entries(DICTIONARY.NATIONALITY),
            country: entries(DICTIONARY.COUNTRY),
            region: entries(DICTIONARY.REGION),
            district: entries(DICTIONARY.DISTRICT),
            documentType: entries(DICTIONARY.DOCUMENT_TYPE),
            department: entries(DICTIONARY.DEPARTMENT),
            position: entries(DICTIONARY.POSITION),
            employmentType: entries(DICTIONARY.EMPLOYMENT_TYPE),
            educationLevel: entries(DICTIONARY.EDUCATION_LEVEL),
            relationType: entries(DICTIONARY.RELATION_TYPE),
            language: entries(DICTIONARY.LANGUAGE),
        };
    }

    async findByName(name: DictionaryName): Promise<DictionaryEntryDto[]> {
        const entries = await this.dictionaries.findByName(name);
        return entries.map((entry) => toDto(name, entry));
    }

    async create(name: DictionaryName, dto: CreateDictionaryEntryDto): Promise<DictionaryEntryDto> {
        if (name === DICTIONARY.DISTRICT) {
            const district = await this.dictionaries.createDistrict({
                code: dto.code,
                name: dto.name,
                regionId: requireRegionId(dto.regionId),
            });
            return toDto(name, district);
        }
        assertNoRegionId(dto.regionId);
        return toDto(name, await this.dictionaries.create(name, { code: dto.code, name: dto.name }));
    }

    async update(name: DictionaryName, id: number, dto: UpdateDictionaryEntryDto): Promise<DictionaryEntryDto> {
        const entry = await this.getExisting(name, id);
        if (name !== DICTIONARY.DISTRICT) assertNoRegionId(dto.regionId);
        assertCanChangeCode(name, entry, dto.code);
        return toDto(name, await this.dictionaries.update(name, id, dto));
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
