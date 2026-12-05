import { ApiPropertyOptional } from '@nestjs/swagger';

export class DictionaryEntryDto {
    id!: number;
    code!: string;
    name!: string;

    @ApiPropertyOptional({ description: 'Present only in the district dictionary' })
    regionId?: number;
}
