export const EMPLOYEE_LIMITS = {
    NAME_MAX_LENGTH: 50,
    MAX_LIST_ITEMS: 20,
    MIN_YEAR: 1900,
    MAX_YEAR: 2100,
} as const;

export const EMPLOYEE_RULES = {
    MIN_HIRE_AGE_YEARS: 16,
    MAX_AGE_YEARS: 100,
    MAX_HIRE_AHEAD_MONTHS: 3,
    MIN_PARENT_AGE_GAP_YEARS: 14,
} as const;

export const EMPLOYEE_SORT = {
    LAST_NAME: 'lastName',
    PERSONNEL_NUMBER: 'personnelNumber',
    HIRE_DATE: 'hireDate',
    BIRTH_DATE: 'birthDate',
    CREATED_AT: 'createdAt',
} as const;

export type EmployeeSort = (typeof EMPLOYEE_SORT)[keyof typeof EMPLOYEE_SORT];

export const SORT_ORDER = { ASC: 'asc', DESC: 'desc' } as const;

export type SortOrder = (typeof SORT_ORDER)[keyof typeof SORT_ORDER];

export const EMPLOYEE_CACHE = { KEY_PREFIX: 'employee', TTL_SECONDS: 600 } as const;

export const employeeCacheKey = (id: number): string => `${EMPLOYEE_CACHE.KEY_PREFIX}:${id}`;

export const BUSINESS_TIME_ZONE = 'Asia/Tashkent';
