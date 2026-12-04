import { IsIn } from 'class-validator';

import { UserStatus } from '../../generated/prisma/client.js';

export const ASSIGNABLE_STATUSES = [UserStatus.ACTIVE, UserStatus.BLOCKED] as const;
export type AssignableStatus = (typeof ASSIGNABLE_STATUSES)[number];

export class UpdateUserStatusDto {
    @IsIn(ASSIGNABLE_STATUSES)
    status!: AssignableStatus;
}
