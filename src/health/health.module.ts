import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { TerminusModule } from '@nestjs/terminus';

@Module({
    controllers: [HealthController],
    imports: [TerminusModule],
})
export class HealthModule {}
