import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from './config/env.validation.js';
import { Logger as PinoLogger } from 'nestjs-pino';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { validationExceptionFactory } from './common/validation/validation-exception.factory.js';
import { API_PREFIX, DOCS_ROUTE, HTTP_HEADER } from './config/global-constants.js';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, { bufferLogs: true, return503OnClosing: true });
    app.useLogger(app.get(PinoLogger));
    app.setGlobalPrefix(API_PREFIX);
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: validationExceptionFactory,
        }),
    );
    app.enableShutdownHooks();

    const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

    const PORT = config.get('PORT', { infer: true });

    app.enableCors({
        origin: [config.get('CORS_ORIGIN', { infer: true })],
        exposedHeaders: [HTTP_HEADER.REQUEST_ID, HTTP_HEADER.RETRY_AFTER],
    });

    const swaggerConfig = new DocumentBuilder()
        .setTitle('CBU HR API')
        .setDescription('Employee personnel card: registration, search, view and edit')
        .setVersion(config.get('APP_COMMIT', { infer: true }))
        .addBearerAuth()
        .build();
    SwaggerModule.setup(DOCS_ROUTE, app, () => SwaggerModule.createDocument(app, swaggerConfig));

    await app.listen(PORT);
    new Logger('Bootstrap').log(`App running on port: ${PORT}`);
}

await bootstrap();
