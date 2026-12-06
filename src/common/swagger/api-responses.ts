import { applyDecorators, HttpStatus, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';

import { ErrorResponseDto } from '@/common/dto/error-response.dto.js';
import { PageMetaDto } from '@/common/pagination/page-meta.dto.js';

const ERROR_DESCRIPTIONS: Partial<Record<HttpStatus, string>> = {
    [HttpStatus.BAD_REQUEST]: 'Validation failed',
    [HttpStatus.UNAUTHORIZED]: 'Missing or invalid credentials',
    [HttpStatus.FORBIDDEN]: 'Not allowed',
    [HttpStatus.NOT_FOUND]: 'Not found',
    [HttpStatus.CONFLICT]: 'Conflicts with existing data',
    [HttpStatus.TOO_MANY_REQUESTS]: 'Rate limit exceeded, see the Retry-After header',
};

export function ApiDataResponse(model: Type<unknown>, status: HttpStatus = HttpStatus.OK) {
    return applyDecorators(
        ApiExtraModels(model),
        ApiResponse({
            status,
            schema: {
                type: 'object',
                required: ['data'],
                properties: { data: { $ref: getSchemaPath(model) } },
            },
        }),
    );
}

export function ApiDataArrayResponse(model: Type<unknown>) {
    return applyDecorators(
        ApiExtraModels(model),
        ApiResponse({
            status: HttpStatus.OK,
            schema: {
                type: 'object',
                required: ['data'],
                properties: { data: { type: 'array', items: { $ref: getSchemaPath(model) } } },
            },
        }),
    );
}

export function ApiPaginatedResponse(model: Type<unknown>, meta: Type<PageMetaDto> = PageMetaDto) {
    return applyDecorators(
        ApiExtraModels(model, meta),
        ApiResponse({
            status: HttpStatus.OK,
            schema: {
                type: 'object',
                required: ['data', 'meta'],
                properties: {
                    data: { type: 'array', items: { $ref: getSchemaPath(model) } },
                    meta: { $ref: getSchemaPath(meta) },
                },
            },
        }),
    );
}

export function ApiErrorResponses(...statuses: HttpStatus[]) {
    return applyDecorators(
        ...statuses.map((status) => ApiResponse({ status, type: ErrorResponseDto, description: ERROR_DESCRIPTIONS[status] })),
    );
}
