import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client.js';
import { EnvironmentVariables } from '@/config/env.validation.js';
import { NODE_ENV } from '@/config/global-constants.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnApplicationShutdown {
    private readonly logger = new Logger(PrismaService.name);

    constructor(config: ConfigService<EnvironmentVariables, true>) {
        const isDev = config.get('NODE_ENV', { infer: true }) === NODE_ENV.DEVELOPMENT;

        super({
            adapter: new PrismaPg({ connectionString: config.get('DATABASE_URL', { infer: true }) }),
            log: isDev ? ['query'] : undefined,
        });
    }

    async onModuleInit(): Promise<void> {
        await this.$connect();
        this.logger.log('PostgreSQL connected');
    }

    async onApplicationShutdown(): Promise<void> {
        await this.$disconnect();
        this.logger.log('PostgreSQL connection closed');
    }
}
