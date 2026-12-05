import { ApiPropertyOptional } from '@nestjs/swagger';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

export class ErrorBodyDto {
    message!: string;

    @ApiPropertyOptional({
        description: 'Present only on validation and uniqueness errors: field name → what is wrong with it',
        type: 'object',
        additionalProperties: { type: 'string' },
        example: { login: ERROR_MESSAGES.validation.loginFormat },
    })
    fields?: Record<string, string>;
}

export class ErrorResponseDto {
    error!: ErrorBodyDto;
}
