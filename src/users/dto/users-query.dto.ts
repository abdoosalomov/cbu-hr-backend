import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../common/pagination/pagination-query.dto.js';
import { UserStatus } from '../../generated/prisma/client.js';

export class UsersQueryDto extends PaginationQueryDto {
    @IsOptional()
    @IsEnum(UserStatus)
    status?: UserStatus;
}
