import 'reflect-metadata';
import 'dotenv/config';
import bcrypt from 'bcrypt';

import { createRequire } from 'node:module';
import { PrismaPg } from '@prisma/adapter-pg';
import countries from 'i18n-iso-countries';
import { PrismaClient, UserRole, UserStatus } from '@/generated/prisma/client.js';
import { validateSeedEnv } from '@/config/env.validation.js';
import { BCRYPT_SALT } from '@/config/global-constants.js';
import { DOCUMENT_TYPE_CODE, RELATION_TYPE_CODE } from '@/dictionaries/constants/system-codes.js';

const require = createRequire(import.meta.url);
countries.registerLocale(require('i18n-iso-countries/langs/ru.json'));

const env = validateSeedEnv(process.env);

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });

interface DictionaryRow {
    code: string;
    name: string;
}

const NATIONALITIES: DictionaryRow[] = [
    { code: 'UZB', name: 'Узбек' },
    { code: 'RUS', name: 'Русский' },
    { code: 'KAR', name: 'Каракалпак' },
    { code: 'TAJ', name: 'Таджик' },
    { code: 'KAZ', name: 'Казах' },
    { code: 'KGZ', name: 'Киргиз' },
    { code: 'TKM', name: 'Туркмен' },
    { code: 'TAT', name: 'Татарин' },
    { code: 'KOR', name: 'Кореец' },
    { code: 'UKR', name: 'Украинец' },
    { code: 'AZE', name: 'Азербайджанец' },
    { code: 'ARM', name: 'Армянин' },
    { code: 'GEO', name: 'Грузин' },
    { code: 'DUN', name: 'Дунганин' },
    { code: 'UYG', name: 'Уйгур' },
    { code: 'TUR', name: 'Турок' },
    { code: 'PER', name: 'Перс' },
    { code: 'ARA', name: 'Араб' },
    { code: 'GER', name: 'Немец' },
    { code: 'JEW', name: 'Еврей' },
    { code: 'ROM', name: 'Цыган' },
    { code: 'BASH', name: 'Башкир' },
    { code: 'MORD', name: 'Мордвин' },
    { code: 'CHE', name: 'Чеченец' },
    { code: 'BEL', name: 'Белорус' },
];

const DOCUMENT_TYPES: DictionaryRow[] = [
    { code: DOCUMENT_TYPE_CODE.UZ_PASSPORT, name: 'Паспорт гражданина РУз' },
    { code: DOCUMENT_TYPE_CODE.UZ_ID_CARD, name: 'ID-карта гражданина РУз' },
    { code: DOCUMENT_TYPE_CODE.FOREIGN_PASSPORT, name: 'Паспорт иностранного гражданина' },
];

const RELATION_TYPES: DictionaryRow[] = [
    { code: RELATION_TYPE_CODE.FATHER, name: 'Отец' },
    { code: RELATION_TYPE_CODE.MOTHER, name: 'Мать' },
    { code: RELATION_TYPE_CODE.SPOUSE, name: 'Супруг(а)' },
    { code: RELATION_TYPE_CODE.SON, name: 'Сын' },
    { code: RELATION_TYPE_CODE.DAUGHTER, name: 'Дочь' },
    { code: RELATION_TYPE_CODE.BROTHER, name: 'Брат' },
    { code: RELATION_TYPE_CODE.SISTER, name: 'Сестра' },
];

const EMPLOYMENT_TYPES: DictionaryRow[] = [
    { code: 'MAIN', name: 'Основная работа' },
    { code: 'INTERNAL_PART_TIME', name: 'Внутреннее совместительство' },
    { code: 'EXTERNAL_PART_TIME', name: 'Внешнее совместительство' },
];

const DEPARTMENTS: DictionaryRow[] = [
    { code: 'IT', name: 'Департамент информационных технологий' },
    { code: 'HR', name: 'Департамент по работе с персоналом' },
    { code: 'OPS', name: 'Операционный департамент' },
    { code: 'CRED', name: 'Кредитный департамент' },
    { code: 'FIN', name: 'Финансовый департамент' },
];

const POSITIONS: DictionaryRow[] = [
    { code: 'HEAD_DEP', name: 'Начальник департамента' },
    { code: 'HEAD_DIV', name: 'Начальник отдела' },
    { code: 'CHIEF_SPEC', name: 'Главный специалист' },
    { code: 'LEAD_SPEC', name: 'Ведущий специалист' },
    { code: 'SPEC', name: 'Специалист' },
];

const EDUCATION_LEVELS: DictionaryRow[] = [
    { code: 'SECONDARY', name: 'Общее среднее' },
    { code: 'VOCATIONAL', name: 'Среднее специальное' },
    { code: 'BACHELOR', name: 'Бакалавриат' },
    { code: 'MASTER', name: 'Магистратура' },
    { code: 'PHD', name: 'Доктор философии (PhD)' },
    { code: 'DSC', name: 'Доктор наук (DSc)' },
];

const LANGUAGES: DictionaryRow[] = [
    { code: 'uz', name: 'Узбекский' },
    { code: 'ru', name: 'Русский' },
    { code: 'en', name: 'Английский' },
    { code: 'kk', name: 'Казахский' },
    { code: 'ky', name: 'Киргизский' },
    { code: 'tg', name: 'Таджикский' },
    { code: 'tk', name: 'Туркменский' },
    { code: 'ar', name: 'Арабский' },
    { code: 'ko', name: 'Корейский' },
    { code: 'tr', name: 'Турецкий' },
    { code: 'fa', name: 'Персидский' },
    { code: 'de', name: 'Немецкий' },
    { code: 'fr', name: 'Французский' },
    { code: 'es', name: 'Испанский' },
    { code: 'zh', name: 'Китайский' },
];

const REGIONS: DictionaryRow[] = [
    { code: 'QOR', name: 'Республика Каракалпакстан' },
    { code: 'AND', name: 'Андижанская область' },
    { code: 'BUX', name: 'Бухарская область' },
    { code: 'JIZ', name: 'Джизакская область' },
    { code: 'QAS', name: 'Кашкадарьинская область' },
    { code: 'NAV', name: 'Навоийская область' },
    { code: 'NAM', name: 'Наманганская область' },
    { code: 'SAM', name: 'Самаркандская область' },
    { code: 'SUR', name: 'Сурхандарьинская область' },
    { code: 'SIR', name: 'Сырдарьинская область' },
    { code: 'TKT', name: 'Ташкентская область' },
    { code: 'FER', name: 'Ферганская область' },
    { code: 'XOR', name: 'Хорезмская область' },
    { code: 'TAS', name: 'г. Ташкент' },
];

interface DistrictRow extends DictionaryRow {
    region: string;
}

const DISTRICTS: DistrictRow[] = [
    { region: 'TAS', code: 'TAS-ALM', name: 'Алмазарский район' },
    { region: 'TAS', code: 'TAS-BEK', name: 'Бектемирский район' },
    { region: 'TAS', code: 'TAS-MIR', name: 'Мирабадский район' },
    { region: 'TAS', code: 'TAS-MUL', name: 'Мирзо-Улугбекский район' },
    { region: 'TAS', code: 'TAS-SER', name: 'Сергелийский район' },
    { region: 'TAS', code: 'TAS-UCH', name: 'Учтепинский район' },
    { region: 'TAS', code: 'TAS-CHI', name: 'Чиланзарский район' },
    { region: 'TAS', code: 'TAS-SHA', name: 'Шайхантахурский район' },
    { region: 'TAS', code: 'TAS-YUN', name: 'Юнусабадский район' },
    { region: 'TAS', code: 'TAS-YAK', name: 'Яккасарайский район' },
    { region: 'TAS', code: 'TAS-YAS', name: 'Яшнабадский район' },
    { region: 'TKT', code: 'TKT-TAS', name: 'Ташкентский район' },
    { region: 'TKT', code: 'TKT-ZAN', name: 'Зангиатинский район' },
    { region: 'TKT', code: 'TKT-KIB', name: 'Кибрайский район' },
    { region: 'TKT', code: 'TKT-CHI', name: 'Чиназский район' },
    { region: 'TKT', code: 'TKT-PSK', name: 'Пскентский район' },
    { region: 'SAM', code: 'SAM-SAM', name: 'г. Самарканд' },
    { region: 'SAM', code: 'SAM-KAT', name: 'Каттакурганский район' },
    { region: 'SAM', code: 'SAM-URG', name: 'Ургутский район' },
    { region: 'SAM', code: 'SAM-JAM', name: 'Джамбайский район' },
    { region: 'BUX', code: 'BUX-BUX', name: 'г. Бухара' },
    { region: 'BUX', code: 'BUX-GIJ', name: 'Гиждуванский район' },
    { region: 'BUX', code: 'BUX-KAG', name: 'Каганский район' },
    { region: 'AND', code: 'AND-AND', name: 'г. Андижан' },
    { region: 'AND', code: 'AND-ASA', name: 'Асакинский район' },
    { region: 'AND', code: 'AND-MAR', name: 'Мархаматский район' },
    { region: 'FER', code: 'FER-FER', name: 'г. Фергана' },
    { region: 'FER', code: 'FER-KOK', name: 'г. Коканд' },
    { region: 'FER', code: 'FER-MAR', name: 'Маргиланский район' },
    { region: 'NAM', code: 'NAM-NAM', name: 'г. Наманган' },
    { region: 'NAM', code: 'NAM-CHU', name: 'Чустский район' },
    { region: 'NAM', code: 'NAM-PAP', name: 'Папский район' },
    { region: 'NAV', code: 'NAV-NAV', name: 'г. Навои' },
    { region: 'NAV', code: 'NAV-ZAR', name: 'г. Зарафшан' },
    { region: 'NAV', code: 'NAV-KAR', name: 'Карманинский район' },
    { region: 'QAS', code: 'QAS-KAR', name: 'г. Карши' },
    { region: 'QAS', code: 'QAS-SHA', name: 'г. Шахрисабз' },
    { region: 'QAS', code: 'QAS-KIT', name: 'Китабский район' },
    { region: 'SUR', code: 'SUR-TER', name: 'г. Термез' },
    { region: 'SUR', code: 'SUR-DEN', name: 'Денауский район' },
    { region: 'SUR', code: 'SUR-SHE', name: 'Шерабадский район' },
    { region: 'JIZ', code: 'JIZ-JIZ', name: 'г. Джизак' },
    { region: 'JIZ', code: 'JIZ-GAL', name: 'Галляаральский район' },
    { region: 'JIZ', code: 'JIZ-ZAA', name: 'Зааминский район' },
    { region: 'SIR', code: 'SIR-GUL', name: 'г. Гулистан' },
    { region: 'SIR', code: 'SIR-YAN', name: 'г. Янгиер' },
    { region: 'SIR', code: 'SIR-SIR', name: 'Сырдарьинский район' },
    { region: 'XOR', code: 'XOR-URG', name: 'г. Ургенч' },
    { region: 'XOR', code: 'XOR-KHI', name: 'г. Хива' },
    { region: 'XOR', code: 'XOR-KHA', name: 'Хазараспский район' },
    { region: 'QOR', code: 'QOR-NUK', name: 'г. Нукус' },
    { region: 'QOR', code: 'QOR-KHO', name: 'г. Ходжейли' },
    { region: 'QOR', code: 'QOR-CHI', name: 'Чимбайский район' },
];

type UpsertDelegate = {
    upsert: (args: {
        where: { code: string };
        update: { name: string };
        create: { code: string; name: string };
    }) => Promise<unknown>;
};

async function upsertDictionary(delegate: UpsertDelegate, rows: DictionaryRow[]): Promise<void> {
    await Promise.all(rows.map((row) => delegate.upsert({ where: { code: row.code }, update: { name: row.name }, create: row })));
}

async function seedDictionaries(): Promise<void> {
    const countryNames = countries.getNames('ru');
    const countryRows = Object.entries(countryNames).map(([code, name]) => ({ code, name }));

    await upsertDictionary(prisma.nationality, NATIONALITIES);
    await upsertDictionary(prisma.country, countryRows);
    await upsertDictionary(prisma.documentType, DOCUMENT_TYPES);
    await upsertDictionary(prisma.relationType, RELATION_TYPES);
    await upsertDictionary(prisma.employmentType, EMPLOYMENT_TYPES);
    await upsertDictionary(prisma.department, DEPARTMENTS);
    await upsertDictionary(prisma.position, POSITIONS);
    await upsertDictionary(prisma.educationLevel, EDUCATION_LEVELS);
    await upsertDictionary(prisma.language, LANGUAGES);

    const regions = await Promise.all(
        REGIONS.map((region) =>
            prisma.region.upsert({
                where: { code: region.code },
                update: { name: region.name },
                create: region,
                select: { id: true, code: true },
            }),
        ),
    );
    const regionIds = new Map(regions.map((row) => [row.code, row.id]));

    await Promise.all(
        DISTRICTS.map((district) => {
            const regionId = regionIds.get(district.region);
            if (!regionId) throw new Error(`Unknown region code: ${district.region}`);

            return prisma.district.upsert({
                where: { code: district.code },
                update: { name: district.name, regionId },
                create: { code: district.code, name: district.name, regionId },
            });
        }),
    );

    console.log(
        `Dictionaries seeded: ${NATIONALITIES.length} nationalities, ${countryRows.length} countries, ` +
            `${REGIONS.length} regions, ${DISTRICTS.length} districts`,
    );
}

async function seedSuperAdmin(): Promise<void> {
    if (
        (await prisma.user.count({
            where: {
                role: UserRole.SUPERADMIN,
                status: UserStatus.ACTIVE,
            },
        })) === 0
    ) {
        const password = await bcrypt.hash(env.SEED_SUPERADMIN_PASSWORD, BCRYPT_SALT);
        await prisma.user.create({
            data: {
                login: env.SEED_SUPERADMIN_LOGIN,
                passwordHash: password,
                fullName: 'Super Admin',
                role: UserRole.SUPERADMIN,
                status: UserStatus.ACTIVE,
            },
        });
    }
}

async function main(): Promise<void> {
    await seedDictionaries();
    await seedSuperAdmin();
}

try {
    await main();
    console.log('Seed completed');
} catch (error: unknown) {
    console.error('Seed failed', error);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
