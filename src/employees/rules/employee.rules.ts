import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { COUNTRY_CODE, DOCUMENT_TYPE_CODE, RELATION_TYPE_CODE } from '@/dictionaries/constants/system-codes.js';
import { Gender, MaritalStatus } from '@/generated/prisma/client.js';

import { EMPLOYEE_RULES } from '@/employees/constants/employee.constants.js';
import type { CreateEmployeeDto } from '@/employees/dto/create-employee.dto.js';

export type IsoDate = string;
export type FieldErrors = Record<string, string>;

export interface EmployeeDraft {
    birthDate: IsoDate;
    gender: Gender;
    maritalStatus: MaritalStatus;
    birthCountryCode: string;
    birthDistrictId: number | null;
    birthPlace: string | null;
    citizenshipCode: string;
    pinfl: string | null;
    documentTypeCode: string;
    documentNumber: string;
    documentIssueDate: IsoDate;
    documentExpiryDate: IsoDate;
    phone: string;
    phoneExtra: string | null;
    hireDate: IsoDate;
    educations: { startYear: number; endYear: number | null }[];
    workHistory: { startDate: IsoDate; endDate: IsoDate | null }[];
    relatives: { relationCode: string; birthDate: IsoDate }[];
    languages: { languageId: number }[];
}

export interface RuleContext {
    today: IsoDate;
    isDocumentChanged: boolean;
}

type TopLevelErrors = Partial<Record<keyof CreateEmployeeDto, string>>;
type ListField = 'educations' | 'workHistory' | 'relatives' | 'languages';
type ItemField<L extends ListField> = keyof CreateEmployeeDto[L][number] & string;

const MESSAGES = ERROR_MESSAGES.employees;
const UZ_DOCUMENT_NUMBER = /^[A-Z]{2}\d{7}$/;
const CITIZEN_DOCUMENT_TYPES: readonly string[] = [DOCUMENT_TYPE_CODE.UZ_PASSPORT, DOCUMENT_TYPE_CODE.UZ_ID_CARD];
const SINGLE_RELATIONS: readonly string[] = [RELATION_TYPE_CODE.FATHER, RELATION_TYPE_CODE.MOTHER, RELATION_TYPE_CODE.SPOUSE];
const PARENT_RELATIONS: readonly string[] = [RELATION_TYPE_CODE.FATHER, RELATION_TYPE_CODE.MOTHER];
const CHILD_RELATIONS: readonly string[] = [RELATION_TYPE_CODE.SON, RELATION_TYPE_CODE.DAUGHTER];

const PINFL_CENTURY_AND_GENDER: Record<string, { century: number; gender: Gender }> = {
    '1': { century: 1800, gender: Gender.M },
    '2': { century: 1800, gender: Gender.F },
    '3': { century: 1900, gender: Gender.M },
    '4': { century: 1900, gender: Gender.F },
    '5': { century: 2000, gender: Gender.M },
    '6': { century: 2000, gender: Gender.F },
};

export const itemPath = <L extends ListField>(list: L, index: number, field: ItemField<L>): string => `${list}.${index}.${field}`;

const yearOf = (date: IsoDate): number => Number(date.slice(0, 4));

function shiftDate(date: IsoDate, { years = 0, months = 0 }: { years?: number; months?: number }): IsoDate {
    const shifted = new Date(Date.UTC(yearOf(date) + years, Number(date.slice(5, 7)) - 1 + months, Number(date.slice(8, 10))));
    return shifted.toISOString().slice(0, 10);
}

function checkAge(draft: EmployeeDraft, { today }: RuleContext): TopLevelErrors {
    const errors: TopLevelErrors = {};
    if (draft.birthDate > today) errors.birthDate = MESSAGES.birthDateInFuture;
    else if (draft.birthDate < shiftDate(today, { years: -EMPLOYEE_RULES.MAX_AGE_YEARS })) errors.birthDate = MESSAGES.tooOld;

    if (draft.hireDate < shiftDate(draft.birthDate, { years: EMPLOYEE_RULES.MIN_HIRE_AGE_YEARS })) {
        errors.hireDate = MESSAGES.tooYoungForHire;
    } else if (draft.hireDate > shiftDate(today, { months: EMPLOYEE_RULES.MAX_HIRE_AHEAD_MONTHS })) {
        errors.hireDate = MESSAGES.hireDateTooFar;
    }
    return errors;
}

function checkBirthPlace(draft: EmployeeDraft): TopLevelErrors {
    if (draft.birthCountryCode === COUNTRY_CODE.UZBEKISTAN) {
        return {
            ...(draft.birthDistrictId === null && { birthDistrictId: MESSAGES.birthDistrictRequired }),
            ...(draft.birthPlace !== null && { birthPlace: MESSAGES.birthPlaceForbidden }),
        };
    }
    return {
        ...(draft.birthPlace === null && { birthPlace: MESSAGES.birthPlaceRequired }),
        ...(draft.birthDistrictId !== null && { birthDistrictId: MESSAGES.birthDistrictForbidden }),
    };
}

function checkDocument(draft: EmployeeDraft, { today, isDocumentChanged }: RuleContext): TopLevelErrors {
    const isCitizen = draft.citizenshipCode === COUNTRY_CODE.UZBEKISTAN;
    const errors: TopLevelErrors = {};

    if (isCitizen && !CITIZEN_DOCUMENT_TYPES.includes(draft.documentTypeCode)) {
        errors.documentTypeId = MESSAGES.documentTypeForCitizen;
    } else if (!isCitizen && draft.documentTypeCode !== DOCUMENT_TYPE_CODE.FOREIGN_PASSPORT) {
        errors.documentTypeId = MESSAGES.documentTypeForForeigner;
    }
    if (isCitizen && !UZ_DOCUMENT_NUMBER.test(draft.documentNumber)) errors.documentNumber = MESSAGES.uzDocumentNumberFormat;

    if (draft.documentIssueDate > today) errors.documentIssueDate = MESSAGES.documentIssuedInFuture;
    else if (draft.documentIssueDate < draft.birthDate) errors.documentIssueDate = MESSAGES.documentIssuedBeforeBirth;

    if (draft.documentExpiryDate <= draft.documentIssueDate) errors.documentExpiryDate = MESSAGES.documentExpiryBeforeIssue;
    else if (isDocumentChanged && draft.documentExpiryDate < today) errors.documentExpiryDate = MESSAGES.documentExpired;
    return errors;
}

function checkPinfl(draft: EmployeeDraft): TopLevelErrors {
    if (draft.pinfl === null) {
        return draft.citizenshipCode === COUNTRY_CODE.UZBEKISTAN ? { pinfl: MESSAGES.pinflRequired } : {};
    }
    const encoded = PINFL_CENTURY_AND_GENDER[draft.pinfl.charAt(0)];
    const day = draft.pinfl.slice(1, 3);
    const month = draft.pinfl.slice(3, 5);
    const year = encoded ? encoded.century + Number(draft.pinfl.slice(5, 7)) : undefined;

    if (!encoded || `${year}-${month}-${day}` !== draft.birthDate) return { pinfl: MESSAGES.pinflBirthDate };
    if (encoded.gender !== draft.gender) return { pinfl: MESSAGES.pinflGender };
    return {};
}

function checkPhones(draft: EmployeeDraft): TopLevelErrors {
    return draft.phoneExtra !== null && draft.phoneExtra === draft.phone ? { phoneExtra: MESSAGES.phoneExtraSame } : {};
}

function checkEducations(draft: EmployeeDraft, { today }: RuleContext): FieldErrors {
    const birthYear = yearOf(draft.birthDate);
    const currentYear = yearOf(today);

    return draft.educations.reduce<FieldErrors>((errors, { startYear, endYear }, index) => {
        const start = itemPath('educations', index, 'startYear');
        const end = itemPath('educations', index, 'endYear');
        return {
            ...errors,
            ...(startYear < birthYear && { [start]: MESSAGES.yearBeforeBirth }),
            ...(startYear > currentYear && { [start]: MESSAGES.yearInFuture }),
            ...(endYear !== null && endYear < startYear && { [end]: MESSAGES.endYearBeforeStart }),
            ...(endYear !== null && endYear > currentYear && { [end]: MESSAGES.yearInFuture }),
        };
    }, {});
}

function checkWorkDates(draft: EmployeeDraft, { today }: RuleContext): FieldErrors {
    return draft.workHistory.reduce<FieldErrors>((errors, { startDate, endDate }, index) => {
        const start = itemPath('workHistory', index, 'startDate');
        const end = itemPath('workHistory', index, 'endDate');
        return {
            ...errors,
            ...(startDate < draft.birthDate && { [start]: MESSAGES.dateBeforeBirth }),
            ...(startDate > today && { [start]: MESSAGES.dateInFuture }),
            ...(endDate !== null && endDate < startDate && { [end]: MESSAGES.endDateBeforeStart }),
            ...(endDate !== null && endDate > today && { [end]: MESSAGES.dateInFuture }),
        };
    }, {});
}

function checkWorkOverlaps(draft: EmployeeDraft, { today }: RuleContext): FieldErrors {
    const periods = draft.workHistory
        .map(({ startDate, endDate }, index) => ({ index, startDate, endDate: endDate ?? today }))
        .toSorted((left, right) => left.startDate.localeCompare(right.startDate));

    const errors: FieldErrors = {};
    let latestEnd: IsoDate | undefined;
    for (const period of periods) {
        if (latestEnd !== undefined && period.startDate <= latestEnd) {
            errors[itemPath('workHistory', period.index, 'startDate')] = MESSAGES.workPeriodsOverlap;
        }
        if (latestEnd === undefined || period.endDate > latestEnd) latestEnd = period.endDate;
    }
    return errors;
}

function checkRelatives(draft: EmployeeDraft, { today }: RuleContext): FieldErrors {
    const youngestParentBirthDate = shiftDate(draft.birthDate, { years: -EMPLOYEE_RULES.MIN_PARENT_AGE_GAP_YEARS });
    const seen = new Set<string>();
    const errors: FieldErrors = {};

    draft.relatives.forEach(({ relationCode, birthDate }, index) => {
        const relation = itemPath('relatives', index, 'relationTypeId');
        const birth = itemPath('relatives', index, 'birthDate');

        if (SINGLE_RELATIONS.includes(relationCode) && seen.has(relationCode)) errors[relation] = MESSAGES.relativeLimitOne;
        else if (relationCode === RELATION_TYPE_CODE.SPOUSE && draft.maritalStatus !== MaritalStatus.MARRIED) {
            errors[relation] = MESSAGES.spouseRequiresMarried;
        }
        seen.add(relationCode);

        if (birthDate > today) errors[birth] = MESSAGES.dateInFuture;
        else if (PARENT_RELATIONS.includes(relationCode) && birthDate > youngestParentBirthDate) {
            errors[birth] = MESSAGES.parentTooYoung;
        } else if (CHILD_RELATIONS.includes(relationCode) && birthDate <= draft.birthDate) {
            errors[birth] = MESSAGES.childNotYounger;
        }
    });
    return errors;
}

function checkLanguages(draft: EmployeeDraft): FieldErrors {
    const seen = new Set<number>();
    const errors: FieldErrors = {};
    draft.languages.forEach(({ languageId }, index) => {
        if (seen.has(languageId)) errors[itemPath('languages', index, 'languageId')] = MESSAGES.languageDuplicate;
        seen.add(languageId);
    });
    return errors;
}

export function collectEmployeeErrors(draft: EmployeeDraft, context: RuleContext): FieldErrors {
    return [
        checkAge(draft, context),
        checkBirthPlace(draft),
        checkDocument(draft, context),
        checkPinfl(draft),
        checkPhones(draft),
        checkEducations(draft, context),
        checkWorkDates(draft, context),
        checkWorkOverlaps(draft, context),
        checkRelatives(draft, context),
        checkLanguages(draft),
    ].reduce<FieldErrors>((all, errors) => ({ ...errors, ...all }), {});
}
