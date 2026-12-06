import { BUSINESS_TIME_ZONE } from '@/employees/constants/employee.constants.js';
import type { IsoDate } from '@/employees/rules/employee.rules.js';

const ISO_DATE_LOCALE = 'en-CA';
const todayFormatter = new Intl.DateTimeFormat(ISO_DATE_LOCALE, { timeZone: BUSINESS_TIME_ZONE });

export const businessToday = (): IsoDate => todayFormatter.format(new Date());
