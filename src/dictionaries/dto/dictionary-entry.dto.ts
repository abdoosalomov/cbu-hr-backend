import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DictionaryEntryDto {
    id!: number;
    code!: string;
    name!: string;

    @ApiProperty({ description: 'System value: the code cannot change and the value cannot be deleted' })
    isSystem!: boolean;

    @ApiPropertyOptional({ description: 'Present only in the district dictionary' })
    regionId?: number;
}
