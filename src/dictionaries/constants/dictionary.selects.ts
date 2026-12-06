export const ENTRY_SELECT = { id: true, code: true, name: true } as const;
export const DISTRICT_SELECT = { ...ENTRY_SELECT, regionId: true } as const;
export const ID_SELECT = { id: true } as const;
export const BY_NAME = { name: 'asc' } as const;
