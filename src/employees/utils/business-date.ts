import { BUSINESS_TIME_ZONE } from '@/employees/constants/employee.constants.js';

const ISO_DATE_LOCALE = 'en-CA';
const todayFormatter = new Intl.DateTimeFormat(ISO_DATE_LOCALE, { timeZone: BUSINESS_TIME_ZONE });

export const businessToday = (): string => todayFormatter.format(new Date());
