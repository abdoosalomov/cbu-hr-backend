import { BadRequestException, ConflictException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import { assertCanChangeCode, assertCanDelete, assertNoRegionId, isSystemEntry, requireRegionId } from './dictionaries.rules.js';
import { DICTIONARY } from '@/dictionaries/constants/dictionary.constants.js';
import { COUNTRY_CODE, DOCUMENT_TYPE_CODE, RELATION_TYPE_CODE } from '@/dictionaries/constants/system-codes.js';
import type { DictionaryEntry } from '@/dictionaries/types/dictionary.types.js';

const entry = (code: string): DictionaryEntry => ({ id: 1, code, name: code });

describe('isSystemEntry', () => {
    it('marks the codes the employee rules depend on', () => {
        expect(isSystemEntry(DICTIONARY.DOCUMENT_TYPE, entry(DOCUMENT_TYPE_CODE.UZ_PASSPORT))).toBe(true);
        expect(isSystemEntry(DICTIONARY.RELATION_TYPE, entry(RELATION_TYPE_CODE.SPOUSE))).toBe(true);
        expect(isSystemEntry(DICTIONARY.COUNTRY, entry(COUNTRY_CODE.UZBEKISTAN))).toBe(true);
    });

    it('leaves other codes and dictionaries editable', () => {
        expect(isSystemEntry(DICTIONARY.COUNTRY, entry('KZ'))).toBe(false);
        expect(isSystemEntry(DICTIONARY.DEPARTMENT, entry(DOCUMENT_TYPE_CODE.UZ_PASSPORT))).toBe(false);
    });
});

describe('assertCanDelete', () => {
    it('forbids deleting a system value', () => {
        expect(() => assertCanDelete(DICTIONARY.COUNTRY, entry(COUNTRY_CODE.UZBEKISTAN))).toThrow(
            new ConflictException(ERROR_MESSAGES.dictionaries.systemEntryDelete),
        );
    });

    it('allows deleting a regular value', () => {
        expect(() => assertCanDelete(DICTIONARY.COUNTRY, entry('KZ'))).not.toThrow();
    });
});

describe('assertCanChangeCode', () => {
    const passport = entry(DOCUMENT_TYPE_CODE.UZ_PASSPORT);

    it('forbids a new code for a system value', () => {
        expect(() => assertCanChangeCode(DICTIONARY.DOCUMENT_TYPE, passport, 'PASSPORT')).toThrow(
            new ConflictException(ERROR_MESSAGES.dictionaries.systemCodeChange),
        );
    });

    it('allows renaming a system value when the code stays the same or is not sent', () => {
        expect(() => assertCanChangeCode(DICTIONARY.DOCUMENT_TYPE, passport, DOCUMENT_TYPE_CODE.UZ_PASSPORT)).not.toThrow();
        expect(() => assertCanChangeCode(DICTIONARY.DOCUMENT_TYPE, passport, undefined)).not.toThrow();
    });

    it('allows a new code for a regular value', () => {
        expect(() => assertCanChangeCode(DICTIONARY.DEPARTMENT, entry('IT'), 'ITD')).not.toThrow();
    });
});

describe('region of a district', () => {
    const regionError = (message: string): BadRequestException =>
        new BadRequestException({ message: ERROR_MESSAGES.validation.failed, fields: { regionId: message } });

    it('is required for a district', () => {
        expect(() => requireRegionId(undefined)).toThrow(regionError(ERROR_MESSAGES.validation.required));
        expect(requireRegionId(14)).toBe(14);
    });

    it('is forbidden for other dictionaries', () => {
        expect(() => assertNoRegionId(14)).toThrow(regionError(ERROR_MESSAGES.validation.unknownField));
        expect(() => assertNoRegionId(undefined)).not.toThrow();
    });
});
