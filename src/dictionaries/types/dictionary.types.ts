import type { DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import type { BY_NAME, ENTRY_SELECT, ID_SELECT } from '@/dictionaries/constants/dictionary.selects.js';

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

interface SimpleEntry {
    id: number;
    code: string;
    name: string;
}

export interface SimpleDictionaryDelegate {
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
