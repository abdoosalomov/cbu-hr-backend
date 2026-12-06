import type { PageMetaDto } from './page-meta.dto.js';

export class Paginated<T, M extends PageMetaDto = PageMetaDto> {
    constructor(
        readonly items: T[],
        readonly meta: M,
    ) {}
}
