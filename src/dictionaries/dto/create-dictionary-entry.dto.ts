import { IsInt, IsOptional, Length, Matches, Min } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import { Trim } from '@/common/validation/trim.decorator.js';

export class CreateDictionaryEntryDto {
    @Trim()
    @Matches(/^[A-Za-z0-9_-]{1,20}$/, { message: ERROR_MESSAGES.validation.codeFormat })
    code!: string;

    @Trim()
    @Length(1, 150, { message: ERROR_MESSAGES.validation.lengthRange })
    name!: string;

    @IsOptional()
    @IsInt({ message: ERROR_MESSAGES.validation.positiveInteger })
    @Min(1, { message: ERROR_MESSAGES.validation.positiveInteger })
    regionId?: number;
}
