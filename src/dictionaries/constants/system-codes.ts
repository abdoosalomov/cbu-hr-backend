import { DICTIONARY, type DictionaryName } from './dictionary.constants.js';

export const DOCUMENT_TYPE_CODE = {
    UZ_PASSPORT: 'UZ_PASSPORT',
    UZ_ID_CARD: 'UZ_ID_CARD',
    FOREIGN_PASSPORT: 'FOREIGN_PASSPORT',
} as const;

export const RELATION_TYPE_CODE = {
    FATHER: 'FATHER',
    MOTHER: 'MOTHER',
    SPOUSE: 'SPOUSE',
    SON: 'SON',
    DAUGHTER: 'DAUGHTER',
    BROTHER: 'BROTHER',
    SISTER: 'SISTER',
} as const;

export const COUNTRY_CODE = {
    UZBEKISTAN: 'UZ',
} as const;

export const SYSTEM_CODES: Partial<Record<DictionaryName, readonly string[]>> = {
    [DICTIONARY.COUNTRY]: Object.values(COUNTRY_CODE),
    [DICTIONARY.DOCUMENT_TYPE]: Object.values(DOCUMENT_TYPE_CODE),
    [DICTIONARY.RELATION_TYPE]: Object.values(RELATION_TYPE_CODE),
};
