import { ApiProperty } from '@nestjs/swagger';

import { PageMetaDto } from '@/common/pagination/page-meta.dto.js';
import type { UserStatusCounts } from '@/users/types/user.types.js';

export class UserStatusCountsDto implements UserStatusCounts {
    PENDING!: number;
    ACTIVE!: number;
    BLOCKED!: number;
}

export class UsersPageMetaDto extends PageMetaDto {
    @ApiProperty({ description: 'Number of users in each status, regardless of the status filter' })
    statusCounts!: UserStatusCountsDto;
}
