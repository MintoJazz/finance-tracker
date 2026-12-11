import type { Page, PageRequest } from "@/types/pagination.types";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type {
    MovementListItem,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";

/** Extrato de uma carteira, já projetado na perspectiva dela. */
export interface IWalletStatementQueries {
    list(
        walletId: number,
        pageRequest: PageRequest,
        filter?: Partial<MovementEntryFilters>
    ): Promise<Page<MovementListItem>>;

    typeOptions(): MovementTypeOption[];
}
