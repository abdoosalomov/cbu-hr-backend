import { Injectable, Logger } from '@nestjs/common';

import { describeError } from '@/common/errors/describe-error.js';
import { Prisma } from '@/generated/prisma/client.js';
import { PRISMA_ERROR_CODE } from '@/prisma/prisma-error-code.js';
import { PrismaService } from '@/prisma/prisma.service.js';
import { RedisService } from '@/redis/redis.service.js';

import {
    DICTIONARY,
    DICTIONARY_CACHE,
    DICTIONARY_NAMES,
    type DictionaryName,
    type SimpleDictionaryName,
} from './dictionary.constants.js';

const ENTRY_SELECT = { id: true, code: true, name: true } as const;
const DISTRICT_SELECT = { ...ENTRY_SELECT, regionId: true } as const;
const ID_SELECT = { id: true } as const;
const BY_NAME = { name: 'asc' } as const;

export interface DictionaryEntry {
    id: number;
    code: string;
    name: string;
    regionId?: number;
}

export interface NewDictionaryEntry {
    code: string;
    name: string;
}

export interface NewDistrictEntry extends NewDictionaryEntry {
    regionId: number;
}

export interface DictionaryEntryChanges {
    code?: string;
    name?: string;
    regionId?: number;
}

export type Dictionaries = Record<DictionaryName, DictionaryEntry[]>;

export class DictionaryEntryInUseError extends Error {}

interface SimpleEntry {
    id: number;
    code: string;
    name: string;
}

interface SimpleDictionaryDelegate {
    findMany(args: { select: typeof ENTRY_SELECT; orderBy: typeof BY_NAME }): Promise<SimpleEntry[]>;
    findUnique(args: { where: { id: number }; select: typeof ENTRY_SELECT }): Promise<SimpleEntry | null>;
    create(args: { data: NewDictionaryEntry; select: typeof ENTRY_SELECT }): Promise<SimpleEntry>;
    update(args: {
        where: { id: number };
        data: { code?: string; name?: string };
        select: typeof ENTRY_SELECT;
    }): Promise<SimpleEntry>;
    delete(args: { where: { id: number }; select: typeof ID_SELECT }): Promise<{ id: number }>;
}

const cacheKey = (name: DictionaryName): string => `${DICTIONARY_CACHE.KEY_PREFIX}:${name}`;

@Injectable()
export class DictionaryRepository {
    private readonly logger = new Logger(DictionaryRepository.name);
    private readonly simple: Record<SimpleDictionaryName, SimpleDictionaryDelegate>;

    constructor(
        private readonly prisma: PrismaService,
        private readonly redis: RedisService,
    ) {
        this.simple = {
            [DICTIONARY.NATIONALITY]: prisma.nationality,
            [DICTIONARY.COUNTRY]: prisma.country,
            [DICTIONARY.REGION]: prisma.region,
            [DICTIONARY.DOCUMENT_TYPE]: prisma.documentType,
            [DICTIONARY.DEPARTMENT]: prisma.department,
            [DICTIONARY.POSITION]: prisma.position,
            [DICTIONARY.EMPLOYMENT_TYPE]: prisma.employmentType,
            [DICTIONARY.EDUCATION_LEVEL]: prisma.educationLevel,
            [DICTIONARY.RELATION_TYPE]: prisma.relationType,
            [DICTIONARY.LANGUAGE]: prisma.language,
        };
    }

    async findAll(): Promise<Dictionaries> {
        const cached = await this.readCache(DICTIONARY_NAMES);
        const entries = await Promise.all(DICTIONARY_NAMES.map(async (name, index) => cached[index] ?? this.loadAndCache(name)));
        return Object.fromEntries(DICTIONARY_NAMES.map((name, index) => [name, entries[index]])) as Dictionaries;
    }

    async findByName(name: DictionaryName): Promise<DictionaryEntry[]> {
        const [cached] = await this.readCache([name]);
        return cached ?? this.loadAndCache(name);
    }

    findById(name: DictionaryName, id: number): Promise<DictionaryEntry | null> {
        return name === DICTIONARY.DISTRICT
            ? this.prisma.district.findUnique({ where: { id }, select: DISTRICT_SELECT })
            : this.simple[name].findUnique({ where: { id }, select: ENTRY_SELECT });
    }

    async create(name: SimpleDictionaryName, entry: NewDictionaryEntry): Promise<DictionaryEntry> {
        const created = await this.simple[name].create({ data: entry, select: ENTRY_SELECT });
        await this.invalidate(name);
        return created;
    }

    async createDistrict(entry: NewDistrictEntry): Promise<DictionaryEntry> {
        const created = await this.prisma.district.create({ data: entry, select: DISTRICT_SELECT });
        await this.invalidate(DICTIONARY.DISTRICT);
        return created;
    }

    async update(name: DictionaryName, id: number, changes: DictionaryEntryChanges): Promise<DictionaryEntry> {
        const updated =
            name === DICTIONARY.DISTRICT
                ? await this.prisma.district.update({ where: { id }, data: changes, select: DISTRICT_SELECT })
                : await this.simple[name].update({
                      where: { id },
                      data: { code: changes.code, name: changes.name },
                      select: ENTRY_SELECT,
                  });
        await this.invalidate(name);
        return updated;
    }

    async delete(name: DictionaryName, id: number): Promise<void> {
        try {
            await (name === DICTIONARY.DISTRICT
                ? this.prisma.district.delete({ where: { id }, select: ID_SELECT })
                : this.simple[name].delete({ where: { id }, select: ID_SELECT }));
        } catch (error: unknown) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === PRISMA_ERROR_CODE.FOREIGN_KEY_VIOLATION) {
                throw new DictionaryEntryInUseError();
            }
            throw error;
        }
        await this.invalidate(name);
    }

    private load(name: DictionaryName): Promise<DictionaryEntry[]> {
        return name === DICTIONARY.DISTRICT
            ? this.prisma.district.findMany({ select: DISTRICT_SELECT, orderBy: BY_NAME })
            : this.simple[name].findMany({ select: ENTRY_SELECT, orderBy: BY_NAME });
    }

    private async readCache(names: readonly DictionaryName[]): Promise<(DictionaryEntry[] | null)[]> {
        try {
            const values = await this.redis.mget(names.map(cacheKey));
            return values.map((value) => (value === null ? null : (JSON.parse(value) as DictionaryEntry[])));
        } catch (error: unknown) {
            this.logger.warn(`Dictionary cache read skipped: ${describeError(error)}`);
            return names.map(() => null);
        }
    }

    private async loadAndCache(name: DictionaryName): Promise<DictionaryEntry[]> {
        const entries = await this.load(name);
        await this.redis
            .set(cacheKey(name), JSON.stringify(entries), 'EX', DICTIONARY_CACHE.TTL_SECONDS)
            .catch((error: unknown) => this.logger.warn(`Dictionary cache write skipped: ${describeError(error)}`));
        return entries;
    }

    private async invalidate(name: DictionaryName): Promise<void> {
        await this.redis
            .del(cacheKey(name))
            .catch((error: unknown) => this.logger.warn(`Dictionary cache invalidation failed: ${describeError(error)}`));
    }
}
