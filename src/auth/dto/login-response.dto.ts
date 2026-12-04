import { ApiProperty } from '@nestjs/swagger';

import { UserRole } from '../../generated/prisma/client.js';

export class LoginUserDto {
    id!: number;
    login!: string;
    fullName!: string;
    role!: UserRole;
}

export class LoginResponseDto {
    @ApiProperty({ description: 'JWT access token. Send it as `Authorization: Bearer <token>`.' })
    token!: string;

    user!: LoginUserDto;
}
