export function describeError(error: unknown): string {
    if (!(error instanceof Error)) return String(error);
    if (error.message) return error.message;
    return 'code' in error && typeof error.code === 'string' ? error.code : error.name;
}
