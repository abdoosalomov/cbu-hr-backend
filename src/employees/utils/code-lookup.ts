export type CodeLookup = (id: number) => string | undefined;

export const areAllKnown = (codes: (string | undefined)[]): codes is string[] => codes.every((code) => code !== undefined);
