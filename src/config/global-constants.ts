export const BCRYPT_SALT = 10;
export const ACCESS_TOKEN_TTL = '8h';
export const TRACE_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
export const RATE_LIMIT = { ttl: 60_000, limit: 100 };
export const AUTH_RATE_LIMIT = { ttl: 60_000, limit: 5 };
