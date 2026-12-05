import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, HealthIndicatorService, PrismaHealthIndicator } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { SkipEnvelope } from '../common/decorators/skip-envelope.decorator.js';
import { EnvironmentVariables } from '../config/env.validation.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

@ApiTags('health')
@Public()
@SkipEnvelope()
@SkipThrottle({ default: true })
@Controller('health')
export class HealthController {
    constructor(
        private readonly health: HealthCheckService,
        private readonly indicators: HealthIndicatorService,
        private readonly prismaHealth: PrismaHealthIndicator,
        private readonly prisma: PrismaService,
        private readonly redis: RedisService,
        private readonly config: ConfigService<EnvironmentVariables, true>,
    ) {}

    @Get()
    @HealthCheck()
    check() {
        return this.health.check([
            () =>
                this.indicators.check('app').up({
                    commit: this.config.get('APP_COMMIT', { infer: true }),
                }),
            this.prismaHealth.pingCheck('db', this.prisma).withTimeout(3000),
            this.indicators
                .check('redis')
                .attempt(() => this.redis.ping())
                .withTimeout(1000)
                .degradedOnFailure(),
        ]);
    }
}
