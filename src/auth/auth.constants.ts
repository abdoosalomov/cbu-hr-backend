import { UserRole } from '@/generated/prisma/client.js';

export const MANAGER_ROLES = [UserRole.SUPERADMIN, UserRole.ADMIN] as const;
