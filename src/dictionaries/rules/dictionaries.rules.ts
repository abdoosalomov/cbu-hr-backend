import { BadRequestException, ConflictException } from '@nestjs/common';

import { validationFailed } from '@/common/errors/validation-failed.exception.js';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import type { DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { SYSTEM_CODES } from '@/dictionaries/constants/system-codes.js';
import type { CreateDictionaryEntryDto } from '@/dictionaries/dto/create-dictionary-entry.dto.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';

const REGION_ID_FIELD = 'regionId' satisfies keyof CreateDictionaryEntryDto;

export const isSystemEntry = (name: DictionaryName, entry: DictionaryEntry): boolean =>
    SYSTEM_CODES[name]?.includes(entry.code) ?? false;

const regionFieldError = (message: string): BadRequestException => validationFailed({ [REGION_ID_FIELD]: message });

export function assertCanDelete(name: DictionaryName, entry: DictionaryEntry): void {
    if (isSystemEntry(name, entry)) throw new ConflictException(ERROR_MESSAGES.dictionaries.systemEntryDelete);
}

export function assertCanChangeCode(name: DictionaryName, entry: DictionaryEntry, nextCode: string | undefined): void {
    if (nextCode !== undefined && nextCode !== entry.code && isSystemEntry(name, entry)) {
        throw new ConflictException(ERROR_MESSAGES.dictionaries.systemCodeChange);
    }
}

export function requireRegionId(regionId: number | undefined): number {
    if (regionId === undefined) throw regionFieldError(ERROR_MESSAGES.validation.required);
    return regionId;
}

export function assertNoRegionId(regionId: number | undefined): void {
    if (regionId !== undefined) throw regionFieldError(ERROR_MESSAGES.validation.unknownField);
}
