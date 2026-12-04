import { UserRole, UserStatus } from '../../generated/prisma/client.js';

export class UserResponseDto {
    id!: number;
    login!: string;
    fullName!: string;
    role!: UserRole;
    status!: UserStatus;
    createdAt!: Date;
}
