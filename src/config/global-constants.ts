export const BCRYPT_SALT = 10;
export const ACCESS_TOKEN_TTL = '8h';
export const TRACE_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
export const RATE_LIMIT = { ttl: 60_000, limit: 100 };
export const AUTH_RATE_LIMIT = { ttl: 60_000, limit: 5 };
export const DEFAULT_THROTTLER = 'default';

export const NODE_ENV = { DEVELOPMENT: 'development', PRODUCTION: 'production' } as const;
export type NodeEnv = (typeof NODE_ENV)[keyof typeof NODE_ENV];

export const API_PREFIX = 'api';
export const HEALTH_PATH = 'health';
export const HEALTH_ROUTE = `/${API_PREFIX}/${HEALTH_PATH}`;
export const DOCS_ROUTE = `${API_PREFIX}/docs`;

export const HTTP_HEADER = { REQUEST_ID: 'X-Request-Id', RETRY_AFTER: 'Retry-After' } as const;
export const AUTH_SCHEME = 'Bearer';
