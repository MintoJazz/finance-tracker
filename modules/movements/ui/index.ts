/**
 * Fachada pública da UI de `movements` (`DEC-001`, `DIR-FE-020`).
 * Outros módulos importam daqui, nunca de subpastas de `modules/movements/ui/`.
 *
 * O extrato é o componente canônico do catálogo (`DIR-FE-022`): consome só `MovementListItem`
 * e as opções de tipo vindas do backend, sem saber de qual conta é (`DIR-FE-021`).
 */
export { StatementList, type StatementListProps } from "./components/statement-list";
export {
    StatementTable,
    type StatementTableProps,
    type StatementTablePaginationContext,
} from "./components/statement-table";
export {
    StatementItemActionsDrawer,
    type StatementItemActionsDrawerProps,
} from "./components/statement-item/statement-item-actions-drawer";
/** Vínculos de um item de contrato canônico (DIR-FE-024); também usados na lista de ciclos. */
export { AccountLinkDetails, AccountLinks } from "./components/account-links";
export { AccountLinksInline } from "./components/account-links/inline";
export {
    MovementFilter,
    type MovementFilterValues,
} from "./components/movement-filter";
export { MovementFilterDrawer } from "./components/movement-filter/drawer";
export { WalletMovementSearch } from "./components/wallet-movement-search";
export {
    STATEMENT_ITEM_ACTIONS,
    type StatementItemAction,
    type StatementItemActionContext,
} from "./menu-actions";
export { useMovementEntryFilters } from "./hooks/use-movement-entry-filters";
export { useWalletMovementFilters } from "./hooks/use-wallet-movement-filters";
export {
    useWalletMovementsPaginated,
    useWalletMovementsInfinite,
} from "./hooks/use-wallet-movements-data";
export {
    getCardMovementEntriesAction,
    getCycleMovementEntriesAction,
} from "./actions/get-cycle-movement-entries.action";
export { getWalletMovementsAction } from "./actions/get-wallet-movements.action";
