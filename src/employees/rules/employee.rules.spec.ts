import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { COUNTRY_CODE, DOCUMENT_TYPE_CODE, RELATION_TYPE_CODE } from '@/dictionaries/constants/system-codes.js';
import { Gender, MaritalStatus } from '@/generated/prisma/client.js';

import { collectEmployeeErrors, type EmployeeDraft, type RuleContext } from './employee.rules.js';

const MESSAGES = ERROR_MESSAGES.employees;
const KAZAKHSTAN = 'KZ';

const citizen = (overrides: Partial<EmployeeDraft> = {}): EmployeeDraft => ({
    birthDate: '1990-05-15',
    gender: Gender.M,
    maritalStatus: MaritalStatus.MARRIED,
    birthCountryCode: COUNTRY_CODE.UZBEKISTAN,
    birthDistrictId: 1,
    birthPlace: null,
    citizenshipCode: COUNTRY_CODE.UZBEKISTAN,
    pinfl: '31505901234567',
    documentTypeCode: DOCUMENT_TYPE_CODE.UZ_PASSPORT,
    documentNumber: 'AA1234567',
    documentIssueDate: '2020-01-10',
    documentExpiryDate: '2030-01-10',
    phone: '+998901234567',
    phoneExtra: null,
    hireDate: '2015-03-01',
    educations: [{ startYear: 2007, endYear: 2011 }],
    workHistory: [{ startDate: '2011-08-01', endDate: '2014-12-31' }],
    relatives: [
        { relationCode: RELATION_TYPE_CODE.FATHER, birthDate: '1960-01-01' },
        { relationCode: RELATION_TYPE_CODE.SPOUSE, birthDate: '1992-02-02' },
        { relationCode: RELATION_TYPE_CODE.SON, birthDate: '2018-06-01' },
    ],
    languages: [{ languageId: 1 }, { languageId: 2 }],
    ...overrides,
});

const foreigner = (overrides: Partial<EmployeeDraft> = {}): EmployeeDraft =>
    citizen({
        birthCountryCode: KAZAKHSTAN,
        birthDistrictId: null,
        birthPlace: 'Алматы',
        citizenshipCode: KAZAKHSTAN,
        pinfl: null,
        documentTypeCode: DOCUMENT_TYPE_CODE.FOREIGN_PASSPORT,
        documentNumber: 'N12345678',
        ...overrides,
    });

const onCreate: RuleContext = { today: '2026-12-06', isDocumentChanged: true };
const onUpdateKeepingDocument: RuleContext = { today: '2026-12-06', isDocumentChanged: false };

describe('collectEmployeeErrors', () => {
    it('accepts a valid citizen of Uzbekistan', () => {
        expect(collectEmployeeErrors(citizen(), onCreate)).toEqual({});
    });

    it('accepts a valid foreign citizen without PINFL', () => {
        expect(collectEmployeeErrors(foreigner(), onCreate)).toEqual({});
    });

    describe('age and hire date', () => {
        it('rejects a birth date in the future', () => {
            expect(collectEmployeeErrors(citizen({ birthDate: '2027-01-01' }), onCreate)).toMatchObject({
                birthDate: MESSAGES.birthDateInFuture,
            });
        });

        it('rejects an employee older than 100 years', () => {
            expect(collectEmployeeErrors(citizen({ birthDate: '1925-12-05', pinfl: null }), onCreate)).toMatchObject({
                birthDate: MESSAGES.tooOld,
            });
        });

        it('accepts an employee who turned 100 today', () => {
            expect(collectEmployeeErrors(citizen({ birthDate: '1926-12-06', pinfl: null }), onCreate)).not.toHaveProperty(
                'birthDate',
            );
        });

        it('rejects an employee younger than 16 on the hire date', () => {
            expect(collectEmployeeErrors(citizen({ hireDate: '2006-05-14' }), onCreate)).toMatchObject({
                hireDate: MESSAGES.tooYoungForHire,
            });
        });

        it('accepts hiring exactly on the 16th birthday', () => {
            expect(collectEmployeeErrors(citizen({ hireDate: '2006-05-15', workHistory: [] }), onCreate)).not.toHaveProperty(
                'hireDate',
            );
        });

        it('rejects a hire date more than 3 months ahead', () => {
            expect(collectEmployeeErrors(citizen({ hireDate: '2027-03-07' }), onCreate)).toMatchObject({
                hireDate: MESSAGES.hireDateTooFar,
            });
        });

        it('accepts a hire date exactly 3 months ahead', () => {
            expect(collectEmployeeErrors(citizen({ hireDate: '2027-03-06' }), onCreate)).toEqual({});
        });
    });

    describe('place of birth', () => {
        it('requires a district for people born in Uzbekistan', () => {
            expect(collectEmployeeErrors(citizen({ birthDistrictId: null }), onCreate)).toMatchObject({
                birthDistrictId: MESSAGES.birthDistrictRequired,
            });
        });

        it('forbids a free-text place for people born in Uzbekistan', () => {
            expect(collectEmployeeErrors(citizen({ birthPlace: 'Ташкент' }), onCreate)).toMatchObject({
                birthPlace: MESSAGES.birthPlaceForbidden,
            });
        });

        it('requires a free-text place for people born abroad', () => {
            expect(collectEmployeeErrors(foreigner({ birthPlace: null }), onCreate)).toMatchObject({
                birthPlace: MESSAGES.birthPlaceRequired,
            });
        });

        it('forbids a district for people born abroad', () => {
            expect(collectEmployeeErrors(foreigner({ birthDistrictId: 1 }), onCreate)).toMatchObject({
                birthDistrictId: MESSAGES.birthDistrictForbidden,
            });
        });
    });

    describe('identity document', () => {
        it('allows only Uzbek documents for citizens', () => {
            expect(
                collectEmployeeErrors(citizen({ documentTypeCode: DOCUMENT_TYPE_CODE.FOREIGN_PASSPORT }), onCreate),
            ).toMatchObject({ documentTypeId: MESSAGES.documentTypeForCitizen });
        });

        it('allows only a foreign passport for foreigners', () => {
            expect(collectEmployeeErrors(foreigner({ documentTypeCode: DOCUMENT_TYPE_CODE.UZ_ID_CARD }), onCreate)).toMatchObject(
                { documentTypeId: MESSAGES.documentTypeForForeigner },
            );
        });

        it('checks the Uzbek document number format for citizens', () => {
            expect(collectEmployeeErrors(citizen({ documentNumber: 'A12345678' }), onCreate)).toMatchObject({
                documentNumber: MESSAGES.uzDocumentNumberFormat,
            });
        });

        it('rejects an issue date in the future', () => {
            expect(collectEmployeeErrors(citizen({ documentIssueDate: '2026-12-07' }), onCreate)).toMatchObject({
                documentIssueDate: MESSAGES.documentIssuedInFuture,
            });
        });

        it('rejects an issue date before the birth date', () => {
            expect(collectEmployeeErrors(citizen({ documentIssueDate: '1990-05-14' }), onCreate)).toMatchObject({
                documentIssueDate: MESSAGES.documentIssuedBeforeBirth,
            });
        });

        it('rejects an expiry date not later than the issue date', () => {
            expect(collectEmployeeErrors(citizen({ documentExpiryDate: '2020-01-10' }), onCreate)).toMatchObject({
                documentExpiryDate: MESSAGES.documentExpiryBeforeIssue,
            });
        });

        it('rejects an expired document when it is entered', () => {
            expect(collectEmployeeErrors(citizen({ documentExpiryDate: '2026-12-05' }), onCreate)).toMatchObject({
                documentExpiryDate: MESSAGES.documentExpired,
            });
        });

        it('accepts a document that expires today', () => {
            expect(collectEmployeeErrors(citizen({ documentExpiryDate: '2026-12-06' }), onCreate)).toEqual({});
        });

        it('keeps an expired document when other fields are edited', () => {
            expect(collectEmployeeErrors(citizen({ documentExpiryDate: '2026-12-05' }), onUpdateKeepingDocument)).toEqual({});
        });
    });

    describe('PINFL', () => {
        it('is required for citizens', () => {
            expect(collectEmployeeErrors(citizen({ pinfl: null }), onCreate)).toMatchObject({
                pinfl: MESSAGES.pinflRequired,
            });
        });

        it('must encode the birth date', () => {
            expect(collectEmployeeErrors(citizen({ pinfl: '31605901234567' }), onCreate)).toMatchObject({
                pinfl: MESSAGES.pinflBirthDate,
            });
        });

        it('must encode the century of birth', () => {
            expect(collectEmployeeErrors(citizen({ pinfl: '51505901234567' }), onCreate)).toMatchObject({
                pinfl: MESSAGES.pinflBirthDate,
            });
        });

        it('must encode the gender', () => {
            expect(collectEmployeeErrors(citizen({ pinfl: '41505901234567' }), onCreate)).toMatchObject({
                pinfl: MESSAGES.pinflGender,
            });
        });

        it('accepts a woman born in the 2000s', () => {
            expect(
                collectEmployeeErrors(
                    citizen({
                        birthDate: '2004-02-29',
                        gender: Gender.F,
                        maritalStatus: MaritalStatus.SINGLE,
                        pinfl: '62902041234567',
                        hireDate: '2024-01-15',
                        educations: [],
                        workHistory: [],
                        relatives: [],
                    }),
                    onCreate,
                ),
            ).toEqual({});
        });

        it('is checked for foreigners too when filled', () => {
            expect(collectEmployeeErrors(foreigner({ pinfl: '31605901234567' }), onCreate)).toMatchObject({
                pinfl: MESSAGES.pinflBirthDate,
            });
        });
    });

    it('rejects an extra phone equal to the main one', () => {
        expect(collectEmployeeErrors(citizen({ phoneExtra: '+998901234567' }), onCreate)).toMatchObject({
            phoneExtra: MESSAGES.phoneExtraSame,
        });
    });

    describe('education', () => {
        it('rejects a start year before the birth year', () => {
            expect(collectEmployeeErrors(citizen({ educations: [{ startYear: 1989, endYear: null }] }), onCreate)).toMatchObject({
                'educations.0.startYear': MESSAGES.yearBeforeBirth,
            });
        });

        it('rejects years after the current one', () => {
            expect(collectEmployeeErrors(citizen({ educations: [{ startYear: 2025, endYear: 2027 }] }), onCreate)).toMatchObject({
                'educations.0.endYear': MESSAGES.yearInFuture,
            });
        });

        it('rejects an end year before the start year', () => {
            expect(collectEmployeeErrors(citizen({ educations: [{ startYear: 2011, endYear: 2007 }] }), onCreate)).toMatchObject({
                'educations.0.endYear': MESSAGES.endYearBeforeStart,
            });
        });
    });

    describe('work history', () => {
        it('rejects a start date before the birth date', () => {
            expect(
                collectEmployeeErrors(citizen({ workHistory: [{ startDate: '1989-01-01', endDate: '2000-01-01' }] }), onCreate),
            ).toMatchObject({ 'workHistory.0.startDate': MESSAGES.dateBeforeBirth });
        });

        it('rejects dates in the future', () => {
            expect(
                collectEmployeeErrors(citizen({ workHistory: [{ startDate: '2011-08-01', endDate: '2027-01-01' }] }), onCreate),
            ).toMatchObject({ 'workHistory.0.endDate': MESSAGES.dateInFuture });
        });

        it('rejects an end date before the start date', () => {
            expect(
                collectEmployeeErrors(citizen({ workHistory: [{ startDate: '2014-01-01', endDate: '2013-01-01' }] }), onCreate),
            ).toMatchObject({ 'workHistory.0.endDate': MESSAGES.endDateBeforeStart });
        });

        it('rejects overlapping periods', () => {
            const workHistory = [
                { startDate: '2010-01-01', endDate: '2012-12-31' },
                { startDate: '2012-06-01', endDate: '2014-01-01' },
            ];
            expect(collectEmployeeErrors(citizen({ workHistory }), onCreate)).toMatchObject({
                'workHistory.1.startDate': MESSAGES.workPeriodsOverlap,
            });
        });

        it('treats an open period as lasting until today', () => {
            const workHistory = [
                { startDate: '2010-01-01', endDate: null },
                { startDate: '2013-01-01', endDate: '2014-01-01' },
            ];
            expect(collectEmployeeErrors(citizen({ workHistory }), onCreate)).toMatchObject({
                'workHistory.1.startDate': MESSAGES.workPeriodsOverlap,
            });
        });

        it('accepts back-to-back periods', () => {
            const workHistory = [
                { startDate: '2010-01-01', endDate: '2012-12-31' },
                { startDate: '2013-01-01', endDate: '2014-01-01' },
            ];
            expect(collectEmployeeErrors(citizen({ workHistory }), onCreate)).toEqual({});
        });
    });

    describe('relatives', () => {
        it('allows only one father', () => {
            const relatives = [
                { relationCode: RELATION_TYPE_CODE.FATHER, birthDate: '1960-01-01' },
                { relationCode: RELATION_TYPE_CODE.FATHER, birthDate: '1961-01-01' },
            ];
            expect(collectEmployeeErrors(citizen({ relatives }), onCreate)).toMatchObject({
                'relatives.1.relationTypeId': MESSAGES.relativeLimitOne,
            });
        });

        it('allows a spouse only for a married employee', () => {
            expect(collectEmployeeErrors(citizen({ maritalStatus: MaritalStatus.SINGLE }), onCreate)).toMatchObject({
                'relatives.1.relationTypeId': MESSAGES.spouseRequiresMarried,
            });
        });

        it('requires a parent to be at least 14 years older', () => {
            const relatives = [{ relationCode: RELATION_TYPE_CODE.MOTHER, birthDate: '1976-05-16' }];
            expect(collectEmployeeErrors(citizen({ relatives }), onCreate)).toMatchObject({
                'relatives.0.birthDate': MESSAGES.parentTooYoung,
            });
        });

        it('requires a child to be younger than the employee', () => {
            const relatives = [{ relationCode: RELATION_TYPE_CODE.DAUGHTER, birthDate: '1990-05-15' }];
            expect(collectEmployeeErrors(citizen({ relatives }), onCreate)).toMatchObject({
                'relatives.0.birthDate': MESSAGES.childNotYounger,
            });
        });

        it('rejects a birth date in the future', () => {
            const relatives = [{ relationCode: RELATION_TYPE_CODE.BROTHER, birthDate: '2027-01-01' }];
            expect(collectEmployeeErrors(citizen({ relatives }), onCreate)).toMatchObject({
                'relatives.0.birthDate': MESSAGES.dateInFuture,
            });
        });
    });

    it('rejects the same language twice', () => {
        expect(collectEmployeeErrors(citizen({ languages: [{ languageId: 3 }, { languageId: 3 }] }), onCreate)).toMatchObject({
            'languages.1.languageId': MESSAGES.languageDuplicate,
        });
    });
});
