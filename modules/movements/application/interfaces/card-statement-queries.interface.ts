import type { Page, PageRequest } from "@/types/pagination.types";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type {
    MovementListItem,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";

/** Extrato de um cartão (lançamentos da fatura), já projetado na perspectiva dele. */
export interface ICardStatementQueries {
    list(
        cardId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>
    ): Promise<Page<MovementListItem>>;

    typeOptions(): MovementTypeOption[];
}
