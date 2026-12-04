import { ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorBodyDto {
    message!: string;

    @ApiPropertyOptional({
        description: 'Present only on validation and uniqueness errors: field name → what is wrong with it',
        type: 'object',
        additionalProperties: { type: 'string' },
        example: { login: 'login must match ^[a-zA-Z0-9._-]{3,50}$' },
    })
    fields?: Record<string, string>;
}

export class ErrorResponseDto {
    error!: ErrorBodyDto;
}
