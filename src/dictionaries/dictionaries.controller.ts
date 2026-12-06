import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MANAGER_ROLES } from '@/auth/constants/auth.constants.js';
import { Roles } from '@/auth/decorators/roles.decorator.js';
import { ParseIdPipe } from '@/common/pipes/parse-id.pipe.js';
import { ApiDataArrayResponse, ApiDataResponse, ApiErrorResponses } from '@/common/swagger/api-responses.js';

import { DictionariesService } from './dictionaries.service.js';
import type { DictionaryName } from '@/dictionaries/constants/dictionary.constants.js';
import { ApiDictionaryNameParam, ParseDictionaryNamePipe } from '@/dictionaries/pipes/parse-dictionary-name.pipe.js';
import { CreateDictionaryEntryDto } from './dto/create-dictionary-entry.dto.js';
import { DictionariesDto } from './dto/dictionaries.dto.js';
import { DictionaryEntryDto } from './dto/dictionary-entry.dto.js';
import { UpdateDictionaryEntryDto } from './dto/update-dictionary-entry.dto.js';

@ApiTags('dictionaries')
@ApiBearerAuth()
@Controller('dictionaries')
export class DictionariesController {
    constructor(private readonly dictionaries: DictionariesService) {}

    @Get()
    @ApiOperation({ summary: 'All 11 dictionaries for the employee form in one response, served from the Redis cache' })
    @ApiDataResponse(DictionariesDto)
    @ApiErrorResponses(HttpStatus.UNAUTHORIZED)
    findAll(): Promise<DictionariesDto> {
        return this.dictionaries.findAll();
    }

    @Get(':name')
    @ApiDictionaryNameParam()
    @ApiOperation({ summary: 'One dictionary, sorted by name' })
    @ApiDataArrayResponse(DictionaryEntryDto)
    @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.NOT_FOUND)
    findByName(@Param('name', ParseDictionaryNamePipe) name: DictionaryName): Promise<DictionaryEntryDto[]> {
        return this.dictionaries.findByName(name);
    }

    @Post(':name')
    @Roles(...MANAGER_ROLES)
    @ApiDictionaryNameParam()
    @ApiOperation({ summary: 'Add a value. regionId is required for district and forbidden elsewhere' })
    @ApiDataResponse(DictionaryEntryDto, HttpStatus.CREATED)
    @ApiErrorResponses(
        HttpStatus.BAD_REQUEST,
        HttpStatus.UNAUTHORIZED,
        HttpStatus.FORBIDDEN,
        HttpStatus.NOT_FOUND,
        HttpStatus.CONFLICT,
    )
    create(
        @Param('name', ParseDictionaryNamePipe) name: DictionaryName,
        @Body() dto: CreateDictionaryEntryDto,
    ): Promise<DictionaryEntryDto> {
        return this.dictionaries.create(name, dto);
    }

    @Patch(':name/:id')
    @Roles(...MANAGER_ROLES)
    @ApiDictionaryNameParam()
    @ApiOperation({ summary: 'Rename a value or change its code. System document and relation type codes cannot change' })
    @ApiDataResponse(DictionaryEntryDto)
    @ApiErrorResponses(
        HttpStatus.BAD_REQUEST,
        HttpStatus.UNAUTHORIZED,
        HttpStatus.FORBIDDEN,
        HttpStatus.NOT_FOUND,
        HttpStatus.CONFLICT,
    )
    update(
        @Param('name', ParseDictionaryNamePipe) name: DictionaryName,
        @Param('id', ParseIdPipe) id: number,
        @Body() dto: UpdateDictionaryEntryDto,
    ): Promise<DictionaryEntryDto> {
        return this.dictionaries.update(name, id, dto);
    }

    @Delete(':name/:id')
    @Roles(...MANAGER_ROLES)
    @ApiDictionaryNameParam()
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete a value. 409 if it is a system value or is used by employee cards' })
    @ApiErrorResponses(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
    delete(@Param('name', ParseDictionaryNamePipe) name: DictionaryName, @Param('id', ParseIdPipe) id: number): Promise<void> {
        return this.dictionaries.delete(name, id);
    }
}
