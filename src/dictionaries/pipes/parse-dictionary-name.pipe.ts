import { Injectable, NotFoundException, ParseEnumPipe } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';

import { DICTIONARY, DICTIONARY_NAMES } from '@/dictionaries/constants/dictionary.constants.js';

@Injectable()
export class ParseDictionaryNamePipe extends ParseEnumPipe<typeof DICTIONARY> {
    constructor() {
        super(DICTIONARY, { exceptionFactory: () => new NotFoundException(ERROR_MESSAGES.dictionaries.unknown) });
    }
}

export const ApiDictionaryNameParam = (): MethodDecorator => ApiParam({ name: 'name', enum: DICTIONARY_NAMES });
