import type { PageMetaDto } from './page-meta.dto.js';

export class Paginated<T> {
    constructor(
        readonly items: T[],
        readonly meta: PageMetaDto,
    ) {}
}
