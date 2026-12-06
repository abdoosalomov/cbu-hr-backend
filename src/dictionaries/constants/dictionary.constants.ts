export const DICTIONARY = {
    NATIONALITY: 'nationality',
    COUNTRY: 'country',
    REGION: 'region',
    DISTRICT: 'district',
    DOCUMENT_TYPE: 'document-type',
    DEPARTMENT: 'department',
    POSITION: 'position',
    EMPLOYMENT_TYPE: 'employment-type',
    EDUCATION_LEVEL: 'education-level',
    RELATION_TYPE: 'relation-type',
    LANGUAGE: 'language',
} as const;

export type DictionaryName = (typeof DICTIONARY)[keyof typeof DICTIONARY];
export type SimpleDictionaryName = Exclude<DictionaryName, typeof DICTIONARY.DISTRICT>;

export const DICTIONARY_NAMES: readonly DictionaryName[] = Object.values(DICTIONARY);

export const DICTIONARY_CACHE = { KEY_PREFIX: 'dict', TTL_SECONDS: 3600 } as const;

export const dictionaryCacheKey = (name: DictionaryName): string => `${DICTIONARY_CACHE.KEY_PREFIX}:${name}`;
