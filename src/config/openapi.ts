import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function buildOpenApiDocument(app: INestApplication, version: string): OpenAPIObject {
    const config = new DocumentBuilder()
        .setTitle('CBU HR API')
        .setDescription('Employee personnel card: registration, search, view and edit')
        .setVersion(version)
        .addBearerAuth()
        .build();
    return SwaggerModule.createDocument(app, config);
}
