import { IsEnum, IsOptional } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { PaginationQueryDto } from '@/common/pagination/pagination-query.dto.js';
import { UserStatus } from '@/generated/prisma/client.js';

export class UsersQueryDto extends PaginationQueryDto {
    @IsOptional()
    @IsEnum(UserStatus, { message: ERROR_MESSAGES.validation.oneOfEnum })
    status?: UserStatus;
}
