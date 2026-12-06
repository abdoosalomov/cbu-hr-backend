import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { ApiDataResponse, ApiErrorResponses } from '@/common/swagger/api-responses.js';
import { AUTH_RATE_LIMIT } from '@/config/global-constants.js';
import { UserResponseDto } from '@/users/dto/user-response.dto.js';
import type { PublicUser } from '@/users/types/user.types.js';
import { AuthService } from './auth.service.js';
import type { AuthUser } from '@/auth/types/auth.types.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { LoginResponseDto } from './dto/login-response.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterResponseDto } from './dto/register-response.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly auth: AuthService) {}

    @Public()
    @Throttle({ default: AUTH_RATE_LIMIT })
    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Self-registration: account is created as VIEWER + PENDING and waits for admin approval' })
    @ApiDataResponse(RegisterResponseDto, HttpStatus.CREATED)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT, HttpStatus.TOO_MANY_REQUESTS)
    register(@Body() dto: RegisterDto): Promise<RegisterResponseDto> {
        return this.auth.register(dto);
    }

    @Public()
    @Throttle({ default: AUTH_RATE_LIMIT })
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Returns a JWT. 401: wrong login or password. 403: account pending approval or blocked' })
    @ApiDataResponse(LoginResponseDto)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.TOO_MANY_REQUESTS)
    login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
        return this.auth.login(dto);
    }

    @Get('me')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Profile of the current user, taken from the database, not from the token' })
    @ApiDataResponse(UserResponseDto)
    @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
    me(@CurrentUser() user: AuthUser): Promise<PublicUser> {
        return this.auth.me(user.id);
    }
}
