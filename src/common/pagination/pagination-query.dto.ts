import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

export class PaginationQueryDto {
    @Type(() => Number)
    @IsInt({ message: ERROR_MESSAGES.validation.integer })
    @Min(1, { message: ERROR_MESSAGES.validation.min })
    page: number = 1;

    @Type(() => Number)
    @IsInt({ message: ERROR_MESSAGES.validation.integer })
    @Min(1, { message: ERROR_MESSAGES.validation.min })
    @Max(100, { message: ERROR_MESSAGES.validation.max })
    limit: number = 20;
}
