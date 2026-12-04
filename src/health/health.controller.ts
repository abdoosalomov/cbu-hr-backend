import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthCheck, HealthCheckService, HealthIndicatorService } from '@nestjs/terminus';
import { EnvironmentVariables } from '../config/env.validation.js';

@Controller('health')
export class HealthController {
    constructor(
        private readonly health: HealthCheckService,
        private readonly indicators: HealthIndicatorService,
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
        ]);
    }
}
