import { PartialType } from '@nestjs/swagger';

import { CreateDictionaryEntryDto } from './create-dictionary-entry.dto.js';

export class UpdateDictionaryEntryDto extends PartialType(CreateDictionaryEntryDto) {}
