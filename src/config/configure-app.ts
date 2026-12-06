import { type INestApplication, ValidationPipe } from '@nestjs/common';

import { validationExceptionFactory } from '@/common/validation/validation-exception.factory.js';
import { API_PREFIX } from '@/config/global-constants.js';

export function configureApp(app: INestApplication): void {
    app.setGlobalPrefix(API_PREFIX);
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: validationExceptionFactory,
        }),
    );
}
