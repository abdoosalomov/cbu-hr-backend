import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MANAGER_ROLES } from '@/auth/constants/auth.constants.js';
import { Roles } from '@/auth/decorators/roles.decorator.js';
import type { Paginated } from '@/common/pagination/paginated.js';
import { ParseIdPipe } from '@/common/pipes/parse-id.pipe.js';
import { ApiDataResponse, ApiErrorResponses, ApiPaginatedResponse } from '@/common/swagger/api-responses.js';

import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { EmployeeDto, EmployeeListItemDto } from './dto/employee.dto.js';
import { EmployeesQueryDto } from './dto/employees-query.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { EmployeesService } from './employees.service.js';

@ApiTags('employees')
@ApiBearerAuth()
@Controller('employees')
export class EmployeesController {
    constructor(private readonly employees: EmployeesService) {}

    @Get()
    @ApiOperation({
        summary:
            'Search by any card field, filters are combined with AND. Names and email match by prefix, free text by substring',
    })
    @ApiPaginatedResponse(EmployeeListItemDto)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED)
    search(@Query() query: EmployeesQueryDto): Promise<Paginated<EmployeeListItemDto>> {
        return this.employees.search(query);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Full card with education, work history, relatives and languages. Served from the Redis cache' })
    @ApiDataResponse(EmployeeDto)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.NOT_FOUND)
    findById(@Param('id', ParseIdPipe) id: number): Promise<EmployeeDto> {
        return this.employees.findById(id);
    }

    @Post()
    @Roles(...MANAGER_ROLES)
    @ApiOperation({ summary: 'Create a card with all child lists in one transaction' })
    @ApiDataResponse(EmployeeDto, HttpStatus.CREATED)
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.CONFLICT)
    create(@Body() dto: CreateEmployeeDto): Promise<EmployeeDto> {
        return this.employees.create(dto);
    }

    @Put(':id')
    @Roles(...MANAGER_ROLES)
    @ApiOperation({ summary: 'Replace the whole card. 409 if version does not match: someone else saved first' })
    @ApiDataResponse(EmployeeDto)
    @ApiErrorResponses(
        HttpStatus.BAD_REQUEST,
        HttpStatus.UNAUTHORIZED,
        HttpStatus.FORBIDDEN,
        HttpStatus.NOT_FOUND,
        HttpStatus.CONFLICT,
    )
    update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateEmployeeDto): Promise<EmployeeDto> {
        return this.employees.update(id, dto);
    }

    @Delete(':id')
    @Roles(...MANAGER_ROLES)
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete a card together with its child lists' })
    @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND)
    delete(@Param('id', ParseIdPipe) id: number): Promise<void> {
        return this.employees.delete(id);
    }
}
