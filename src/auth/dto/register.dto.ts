import { Length, Matches, MaxLength, MinLength } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

export class RegisterDto {
    @Matches(/^[a-zA-Z0-9._-]{3,50}$/, { message: ERROR_MESSAGES.validation.loginFormat })
    login!: string;

    @MinLength(8, { message: ERROR_MESSAGES.validation.minLength })
    @MaxLength(72, { message: ERROR_MESSAGES.validation.maxLength })
    password!: string;

    @Length(1, 150, { message: ERROR_MESSAGES.validation.lengthRange })
    fullName!: string;
}
