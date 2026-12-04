import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { BCRYPT_SALT } from '../config/global-constants.js';
import { Prisma, UserStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { JwtPayload } from './auth.types.js';
import type { LoginResponseDto } from './dto/login-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterResponseDto } from './dto/register-response.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('timing-equalizer', BCRYPT_SALT);

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwt: JwtService,
    ) {}

    async register(dto: RegisterDto): Promise<RegisterResponseDto> {
        const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT);

        try {
            return await this.prisma.user.create({
                data: { login: dto.login, passwordHash, fullName: dto.fullName },
                select: { id: true, login: true },
            });
        } catch (error: unknown) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw new ConflictException('Login already exists');
            }
            throw error;
        }
    }

    async login(dto: LoginDto): Promise<LoginResponseDto> {
        const user = await this.prisma.user.findUnique({
            where: { login: dto.login },
            select: {
                passwordHash: true,
                id: true,
                login: true,
                fullName: true,
                role: true,
                status: true,
            },
        });

        const passwordMatches = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
        if (!user || !passwordMatches) throw new UnauthorizedException('Invalid login or password');

        if (user.status === UserStatus.PENDING) throw new ForbiddenException('Account is pending approval');
        if (user.status === UserStatus.BLOCKED) throw new ForbiddenException('Account is blocked');

        const payload: JwtPayload = { sub: user.id };
        const token = await this.jwt.signAsync(payload);

        return {
            token,
            user: { id: user.id, login: user.login, fullName: user.fullName, role: user.role },
        };
    }
}
