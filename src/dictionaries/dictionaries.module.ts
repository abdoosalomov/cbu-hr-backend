import { Module } from '@nestjs/common';

import { DictionariesController } from './dictionaries.controller.js';
import { DictionariesService } from './dictionaries.service.js';
import { DictionaryRepository } from './dictionary.repository.js';

@Module({
    controllers: [DictionariesController],
    providers: [DictionariesService, DictionaryRepository],
    exports: [DictionaryRepository],
})
export class DictionariesModule {}
