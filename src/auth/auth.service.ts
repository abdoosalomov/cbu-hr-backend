import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { BCRYPT_SALT } from '@/config/global-constants.js';
import { UserStatus } from '@/generated/prisma/client.js';
import { DUMMY_PASSWORD_HASH } from '@/auth/constants/auth.constants.js';
import type { JwtPayload } from '@/auth/types/auth.types.js';
import type { PublicUser } from '@/users/types/user.types.js';
import { UserRepository } from '@/users/user.repository.js';
import type { LoginResponseDto } from './dto/login-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterResponseDto } from './dto/register-response.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
    constructor(
        private readonly users: UserRepository,
        private readonly jwt: JwtService,
    ) {}

    async register(dto: RegisterDto): Promise<RegisterResponseDto> {
        const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT);
        const { id, login } = await this.users.create({ login: dto.login, passwordHash, fullName: dto.fullName });
        return { id, login };
    }

    async login(dto: LoginDto): Promise<LoginResponseDto> {
        const user = await this.users.findLoginCandidate(dto.login);

        const passwordMatches = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
        if (!user || !passwordMatches) throw new UnauthorizedException(ERROR_MESSAGES.auth.invalidCredentials);

        if (user.status === UserStatus.PENDING) throw new ForbiddenException(ERROR_MESSAGES.auth.pendingApproval);
        if (user.status === UserStatus.BLOCKED) throw new ForbiddenException(ERROR_MESSAGES.auth.blocked);

        const payload: JwtPayload = { sub: user.id };
        const token = await this.jwt.signAsync(payload);

        return {
            token,
            user: { id: user.id, login: user.login, fullName: user.fullName, role: user.role },
        };
    }

    async me(userId: number): Promise<PublicUser> {
        const user = await this.users.findById(userId);
        if (!user) throw new NotFoundException(ERROR_MESSAGES.users.notFound);
        return user;
    }
}
