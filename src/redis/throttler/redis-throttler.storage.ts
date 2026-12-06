import { Logger } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';

import { describeError } from '@/common/errors/describe-error.js';
import type { RedisService } from '@/redis/redis.service.js';

interface ThrottlerStorageRecord {
    totalHits: number;
    timeToExpire: number;
    isBlocked: boolean;
    timeToBlockExpire: number;
}

const THROTTLE_KEY_PREFIX = 'throttle';

const UNLIMITED: ThrottlerStorageRecord = { totalHits: 0, timeToExpire: 0, isBlocked: false, timeToBlockExpire: 0 };

const toSeconds = (ms: number): number => Math.max(0, Math.ceil(ms / 1000));

export class RedisThrottlerStorage implements ThrottlerStorage {
    private readonly logger = new Logger(RedisThrottlerStorage.name);

    constructor(private readonly redis: RedisService) {}

    async increment(
        key: string,
        ttl: number,
        limit: number,
        _blockDuration: number,
        throttlerName: string,
    ): Promise<ThrottlerStorageRecord> {
        const redisKey = `${THROTTLE_KEY_PREFIX}:${throttlerName}:${key}`;

        try {
            const results = await this.redis.multi().incr(redisKey).pexpire(redisKey, ttl, 'NX').pttl(redisKey).exec();
            if (!results) throw new Error('Redis transaction was aborted');

            const [[incrError, hits], , [pttlError, remainingMs]] = results;
            if (incrError || pttlError) throw incrError ?? pttlError;

            const totalHits = Number(hits);
            const timeToExpire = toSeconds(Number(remainingMs));
            const isBlocked = totalHits > limit;

            return { totalHits, timeToExpire, isBlocked, timeToBlockExpire: isBlocked ? timeToExpire : 0 };
        } catch (error: unknown) {
            this.logger.warn(`Rate limit skipped, Redis unavailable: ${describeError(error)}`);
            return UNLIMITED;
        }
    }
}
