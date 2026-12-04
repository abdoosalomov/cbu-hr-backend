import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from './config/env.validation.js';
import { Logger as PinoLogger } from 'nestjs-pino';
import { Logger } from '@nestjs/common';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, { bufferLogs: true, return503OnClosing: true });
    app.useLogger(app.get(PinoLogger));
    app.setGlobalPrefix('api');
    app.enableShutdownHooks();

    const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

    const PORT = config.get('PORT', { infer: true });

    await app.listen(PORT);
    new Logger('Bootstrap').log(`App running on port: ${PORT}`);
}

await bootstrap();
