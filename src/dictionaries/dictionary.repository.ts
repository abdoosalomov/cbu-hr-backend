import { Injectable, Logger } from '@nestjs/common';

import { describeError } from '@/common/errors/describe-error.js';
import {
    DICTIONARY,
    DICTIONARY_CACHE,
    DICTIONARY_NAMES,
    dictionaryCacheKey,
    type DictionaryName,
    type SimpleDictionaryName,
} from '@/dictionaries/constants/dictionary.constants.js';
import { BY_NAME, DISTRICT_SELECT, ENTRY_SELECT, ID_SELECT } from '@/dictionaries/constants/dictionary.selects.js';
import { DictionaryEntryInUseError } from '@/dictionaries/errors/dictionary-entry-in-use.error.js';
import type {
    Dictionaries,
    DictionaryEntry,
    DictionaryEntryChanges,
    NewDictionaryEntry,
    NewDistrictEntry,
    SimpleDictionaryDelegate,
} from '@/dictionaries/types/dictionary.types.js';
import { Prisma } from '@/generated/prisma/client.js';
import { PRISMA_ERROR_CODE } from '@/prisma/constants/prisma-error-code.js';
import { PrismaService } from '@/prisma/prisma.service.js';
import { RedisService } from '@/redis/redis.service.js';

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
            const values = await this.redis.mget(names.map(dictionaryCacheKey));
            return values.map((value) => (value === null ? null : (JSON.parse(value) as DictionaryEntry[])));
        } catch (error: unknown) {
            this.logger.warn(`Dictionary cache read skipped: ${describeError(error)}`);
            return names.map(() => null);
        }
    }

    private async loadAndCache(name: DictionaryName): Promise<DictionaryEntry[]> {
        const entries = await this.load(name);
        await this.redis
            .set(dictionaryCacheKey(name), JSON.stringify(entries), 'EX', DICTIONARY_CACHE.TTL_SECONDS)
            .catch((error: unknown) => this.logger.warn(`Dictionary cache write skipped: ${describeError(error)}`));
        return entries;
    }

    private async invalidate(name: DictionaryName): Promise<void> {
        await this.redis
            .del(dictionaryCacheKey(name))
            .catch((error: unknown) => this.logger.warn(`Dictionary cache invalidation failed: ${describeError(error)}`));
    }
}
