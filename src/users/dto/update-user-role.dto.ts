import { IsIn } from 'class-validator';

import { UserRole } from '../../generated/prisma/client.js';

export const ASSIGNABLE_ROLES = [UserRole.VIEWER, UserRole.ADMIN] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export class UpdateUserRoleDto {
    @IsIn(ASSIGNABLE_ROLES)
    role!: AssignableRole;
}
