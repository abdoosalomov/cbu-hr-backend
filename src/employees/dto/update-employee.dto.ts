import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import { CreateEmployeeDto } from './create-employee.dto.js';

export class UpdateEmployeeDto extends CreateEmployeeDto {
    @ApiProperty({ description: 'Version of the card the form was opened with. A mismatch means someone else saved first: 409' })
    @IsInt({ message: ERROR_MESSAGES.validation.positiveInteger })
    @Min(1, { message: ERROR_MESSAGES.validation.positiveInteger })
    version!: number;
}
