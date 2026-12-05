import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

export class LoginDto {
    @IsString({ message: ERROR_MESSAGES.validation.string })
    @IsNotEmpty({ message: ERROR_MESSAGES.validation.required })
    @MaxLength(50, { message: ERROR_MESSAGES.validation.maxLength })
    login!: string;

    @IsString({ message: ERROR_MESSAGES.validation.string })
    @IsNotEmpty({ message: ERROR_MESSAGES.validation.required })
    @MaxLength(72, { message: ERROR_MESSAGES.validation.maxLength })
    password!: string;
}
