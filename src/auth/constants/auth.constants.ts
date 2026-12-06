import bcrypt from 'bcrypt';

import { BCRYPT_SALT } from '@/config/global-constants.js';
import { UserRole } from '@/generated/prisma/client.js';

export const MANAGER_ROLES = [UserRole.SUPERADMIN, UserRole.ADMIN] as const;

export const DUMMY_PASSWORD_HASH = bcrypt.hashSync('timing-equalizer', BCRYPT_SALT);
