import { DictionaryEntryDto } from './dictionary-entry.dto.js';

export class DictionariesDto {
    nationality!: DictionaryEntryDto[];
    country!: DictionaryEntryDto[];
    region!: DictionaryEntryDto[];
    district!: DictionaryEntryDto[];
    documentType!: DictionaryEntryDto[];
    department!: DictionaryEntryDto[];
    position!: DictionaryEntryDto[];
    employmentType!: DictionaryEntryDto[];
    educationLevel!: DictionaryEntryDto[];
    relationType!: DictionaryEntryDto[];
    language!: DictionaryEntryDto[];
}
