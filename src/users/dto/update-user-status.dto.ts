import { IsIn } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { UserStatus } from '@/generated/prisma/client.js';

export const ASSIGNABLE_STATUSES = [UserStatus.ACTIVE, UserStatus.BLOCKED] as const;
export type AssignableStatus = (typeof ASSIGNABLE_STATUSES)[number];

export class UpdateUserStatusDto {
    @IsIn(ASSIGNABLE_STATUSES, { message: ERROR_MESSAGES.validation.oneOf })
    status!: AssignableStatus;
}
