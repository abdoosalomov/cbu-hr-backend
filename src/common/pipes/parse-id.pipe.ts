import { BadRequestException, Injectable, ParseIntPipe } from '@nestjs/common';

import { ERROR_MESSAGES } from '../messages/error-messages.js';

@Injectable()
export class ParseIdPipe extends ParseIntPipe {
    constructor() {
        super({ exceptionFactory: () => new BadRequestException(ERROR_MESSAGES.common.invalidId) });
    }
}
