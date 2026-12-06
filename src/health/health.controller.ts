import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, HealthIndicatorService, PrismaHealthIndicator } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '@/auth/decorators/public.decorator.js';
import { SkipEnvelope } from '@/common/decorators/skip-envelope.decorator.js';
import { EnvironmentVariables } from '@/config/env.validation.js';
import { DEFAULT_THROTTLER, HEALTH_PATH } from '@/config/global-constants.js';
import { PrismaService } from '@/prisma/prisma.service.js';
import { RedisService } from '@/redis/redis.service.js';
import { HEALTH_INDICATOR } from '@/health/constants/health.constants.js';

@ApiTags('health')
@Public()
@SkipEnvelope()
@SkipThrottle({ [DEFAULT_THROTTLER]: true })
@Controller(HEALTH_PATH)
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
    @ApiOperation({ summary: 'Liveness check: database, Redis (degraded, not down, when unavailable) and the running commit' })
    @HealthCheck()
    check() {
        return this.health.check([
            () =>
                this.indicators.check(HEALTH_INDICATOR.APP).up({
                    commit: this.config.get('APP_COMMIT', { infer: true }),
                }),
            this.prismaHealth.pingCheck(HEALTH_INDICATOR.DB, this.prisma).withTimeout(3000),
            this.indicators
                .check(HEALTH_INDICATOR.REDIS)
                .attempt(() => this.redis.ping())
                .withTimeout(1000)
                .degradedOnFailure(),
        ]);
    }
}
