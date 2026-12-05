import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EnvironmentVariables, validateEnv } from './config/env.validation.js';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { LoggerModule, Params } from 'nestjs-pino';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { RATE_LIMIT, TRACE_ID_PATTERN } from './config/global-constants.js';
import { RedisModule } from './redis/redis.module.js';
import { RedisService } from './redis/redis.service.js';
import { RedisThrottlerStorage } from './redis/redis-throttler.storage.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validate: validateEnv,
        }),
        RedisModule,
        ThrottlerModule.forRootAsync({
            inject: [RedisService],
            useFactory: (redis: RedisService) => ({
                throttlers: [{ name: 'default', ...RATE_LIMIT }],
                errorMessage: 'Too many requests, try again later',
                storage: new RedisThrottlerStorage(redis),
            }),
        }),
        PrismaModule,
        AuthModule,
        UsersModule,
        HealthModule,
        LoggerModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService<EnvironmentVariables, true>): Params<Request, Response> => {
                const isDev = config.get('NODE_ENV', { infer: true }) === 'development';
                return {
                    pinoHttp: {
                        quietReqLogger: true,
                        level: isDev ? 'debug' : 'info',
                        transport: isDev
                            ? {
                                  target: 'pino-pretty',
                                  options: { singleLine: true },
                              }
                            : undefined,
                        genReqId: (req, res) => {
                            const incoming = req.headers['x-request-id'];
                            const id = typeof incoming === 'string' && TRACE_ID_PATTERN.test(incoming) ? incoming : randomUUID();
                            res.setHeader('X-Request-Id', id);
                            return id;
                        },
                        customAttributeKeys: { reqId: 'traceId' },
                        autoLogging: {
                            ignore: (req) => req.url === '/api/health',
                        },
                        redact: ['req.headers.authorization'],
                    },
                };
            },
        }),
    ],
    providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
    ],
})
export class AppModule {}
