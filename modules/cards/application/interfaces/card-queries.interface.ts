import { Page, PageRequest } from "@/types/pagination.types";
import { BaseFilter } from "@/types/filters.types";
import type { EntityOption } from "@/types/entity.types";
import { CardSummary } from "@/domain/cards/models/card.schema";
import { CardDetails } from "@/domain/cards/models/card-details.schema";

export interface ICardQueries {
    listCardsByContextId(
        contextId: number,
        pageRequest: PageRequest,
        filter?: BaseFilter
    ): Promise<Page<CardSummary>>;
    /** Identidade dos cartões ativos, para seletores que não mostram limite (DIR-ARQ-015). */
    listCardOptions(contextId: number): Promise<EntityOption[]>;
    /** Todos os cartões ativos, sem paginação, para seletores que mostram limite. */
    listActiveCards(contextId: number): Promise<CardSummary[]>;
    /** Inclui arquivados, com `isArchived` (DIR-ARQ-010). */
    findCardById(id: number, contextId: number): Promise<CardSummary | null>;
    findCardDetailsById(id: number, contextId: number): Promise<CardDetails | null>;
}
