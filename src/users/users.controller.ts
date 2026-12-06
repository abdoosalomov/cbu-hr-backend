import { Body, Controller, Get, HttpStatus, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MANAGER_ROLES } from '@/auth/constants/auth.constants.js';
import type { AuthUser } from '@/auth/types/auth.types.js';
import { CurrentUser } from '@/auth/decorators/current-user.decorator.js';
import { Roles } from '@/auth/decorators/roles.decorator.js';
import type { Paginated } from '@/common/pagination/paginated.js';
import { ParseIdPipe } from '@/common/pipes/parse-id.pipe.js';
import { ApiDataResponse, ApiErrorResponses, ApiPaginatedResponse } from '@/common/swagger/api-responses.js';
import { UserRole } from '@/generated/prisma/client.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersPageMetaDto } from './dto/users-page-meta.dto.js';
import { UsersQueryDto } from './dto/users-query.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Roles(...MANAGER_ROLES)
@Controller('users')
export class UsersController {
    constructor(private readonly users: UsersService) {}

    @Get()
    @ApiOperation({ summary: 'List system users, optionally filtered by status (e.g. PENDING to see who waits for approval)' })
    @ApiPaginatedResponse(UserResponseDto, UsersPageMetaDto)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
    findMany(@Query() query: UsersQueryDto): Promise<Paginated<UserResponseDto, UsersPageMetaDto>> {
        return this.users.findMany(query);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: 'Approve or block a user. ADMIN may manage only VIEWERs; nobody may change their own status' })
    @ApiDataResponse(UserResponseDto)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
    updateStatus(
        @CurrentUser() actor: AuthUser,
        @Param('id', ParseIdPipe) id: number,
        @Body() dto: UpdateUserStatusDto,
    ): Promise<UserResponseDto> {
        return this.users.updateStatus(actor, id, dto.status);
    }

    @Patch(':id/role')
    @Roles(UserRole.SUPERADMIN)
    @ApiOperation({ summary: 'Switch a user between VIEWER and ADMIN. SUPERADMIN only' })
    @ApiDataResponse(UserResponseDto)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
    updateRole(
        @CurrentUser() actor: AuthUser,
        @Param('id', ParseIdPipe) id: number,
        @Body() dto: UpdateUserRoleDto,
    ): Promise<UserResponseDto> {
        return this.users.updateRole(actor, id, dto.role);
    }
}
