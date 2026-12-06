import { BadRequestException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

export const validationFailed = (fields: Record<string, string>): BadRequestException =>
    new BadRequestException({ message: ERROR_MESSAGES.validation.failed, fields });
