import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

import { describeError } from '../common/errors/describe-error.js';
import { EnvironmentVariables } from '../config/env.validation.js';

@Injectable()
export class RedisService extends Redis implements OnModuleInit, OnApplicationShutdown {
    private readonly logger = new Logger(RedisService.name);

    constructor(config: ConfigService<EnvironmentVariables, true>) {
        super(config.get('REDIS_URL', { infer: true }), {
            lazyConnect: true,
            maxRetriesPerRequest: 1,
            enableOfflineQueue: false,
        });

        this.on('error', (error: Error) => this.logger.warn(`Redis error: ${describeError(error)}`));
        this.on('ready', () => this.logger.log('Redis connected'));
    }

    async onModuleInit(): Promise<void> {
        await this.connect().catch((error: unknown) => {
            this.logger.warn(`Redis unavailable at startup, running without cache and rate limits: ${describeError(error)}`);
        });
    }

    async onApplicationShutdown(): Promise<void> {
        if (this.status === 'end') return;
        await this.quit();
        this.logger.log('Redis connection closed');
    }
}
