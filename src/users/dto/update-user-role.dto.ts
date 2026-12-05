import { IsIn } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { UserRole } from '@/generated/prisma/client.js';

export const ASSIGNABLE_ROLES = [UserRole.VIEWER, UserRole.ADMIN] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export class UpdateUserRoleDto {
    @IsIn(ASSIGNABLE_ROLES, { message: ERROR_MESSAGES.validation.oneOf })
    role!: AssignableRole;
}
