import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from './config/env.validation.js';
import { Logger as PinoLogger } from 'nestjs-pino';
import { Logger } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { configureApp } from './config/configure-app.js';
import { buildOpenApiDocument } from './config/openapi.js';
import { DOCS_ROUTE, HTTP_HEADER } from './config/global-constants.js';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, { bufferLogs: true, return503OnClosing: true });
    app.useLogger(app.get(PinoLogger));
    configureApp(app);
    app.enableShutdownHooks();

    const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

    const PORT = config.get('PORT', { infer: true });

    app.enableCors({
        origin: [config.get('CORS_ORIGIN', { infer: true })],
        exposedHeaders: [HTTP_HEADER.REQUEST_ID, HTTP_HEADER.RETRY_AFTER],
    });

    const commit = config.get('APP_COMMIT', { infer: true });
    SwaggerModule.setup(DOCS_ROUTE, app, () => buildOpenApiDocument(app, commit));

    await app.listen(PORT);
    new Logger('Bootstrap').log(`App running on port: ${PORT}`);
}

await bootstrap();
