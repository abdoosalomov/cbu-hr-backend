import type { RedisService } from '@/redis/redis.service.js';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';

type ExecResult = [Error | null, unknown][] | null;

const TTL_MS = 60_000;
const LIMIT = 5;

function redisReturning(exec: () => Promise<ExecResult>): RedisService {
    const pipeline = {
        incr: () => pipeline,
        pexpire: () => pipeline,
        pttl: () => pipeline,
        exec,
    };
    return { multi: () => pipeline } as unknown as RedisService;
}

const increment = (redis: RedisService) => new RedisThrottlerStorage(redis).increment('ip', TTL_MS, LIMIT, 0, 'default');

describe('RedisThrottlerStorage', () => {
    it('counts hits and reports seconds until the window resets', async () => {
        const redis = redisReturning(async () => [
            [null, 3],
            [null, 1],
            [null, 41_500],
        ]);
        expect(await increment(redis)).toEqual({ totalHits: 3, timeToExpire: 42, isBlocked: false, timeToBlockExpire: 0 });
    });

    it('blocks once the limit is exceeded', async () => {
        const redis = redisReturning(async () => [
            [null, LIMIT + 1],
            [null, 0],
            [null, 10_000],
        ]);
        expect(await increment(redis)).toEqual({ totalHits: 6, timeToExpire: 10, isBlocked: true, timeToBlockExpire: 10 });
    });

    it('lets requests through when Redis is down', async () => {
        const redis = redisReturning(async () => {
            throw new Error('connection refused');
        });
        expect(await increment(redis)).toEqual({ totalHits: 0, timeToExpire: 0, isBlocked: false, timeToBlockExpire: 0 });
    });

    it('lets requests through when the transaction is aborted', async () => {
        expect(await increment(redisReturning(async () => null))).toMatchObject({ isBlocked: false, totalHits: 0 });
    });
});
