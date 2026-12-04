import { Length, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
    @Matches(/^[a-zA-Z0-9._-]{3,50}$/)
    login!: string;

    @MinLength(8)
    @MaxLength(72)
    password!: string;

    @Length(1, 150)
    fullName!: string;
}
