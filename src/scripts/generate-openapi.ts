import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';

import { AppModule } from '@/app.module.js';
import { configureApp } from '@/config/configure-app.js';
import { buildOpenApiDocument } from '@/config/openapi.js';

const OPENAPI_FILE = 'openapi.json';
const OPENAPI_FILE_VERSION = '1.0.0';
const JSON_INDENT = 4;

const app = await NestFactory.create(AppModule, { preview: true, logger: false });
configureApp(app);

const document = buildOpenApiDocument(app, OPENAPI_FILE_VERSION);
await writeFile(OPENAPI_FILE, `${JSON.stringify(document, null, JSON_INDENT)}\n`);
await app.close();

console.log(`OpenAPI document written to ${OPENAPI_FILE}: ${Object.keys(document.paths).length} paths`);
