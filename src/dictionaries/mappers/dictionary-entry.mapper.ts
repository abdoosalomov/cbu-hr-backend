import type { DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import type { DictionaryEntryDto } from '@/dictionaries/dto/dictionary-entry.dto.js';
import { isSystemEntry } from '@/dictionaries/rules/dictionaries.rules.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';

export const toDictionaryEntryDto = (name: DictionaryName, entry: DictionaryEntry): DictionaryEntryDto => ({
    ...entry,
    isSystem: isSystemEntry(name, entry),
});
