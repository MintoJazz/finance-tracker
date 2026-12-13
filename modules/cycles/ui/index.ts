/**
 * Fachada pública da UI de `cycles` (`DEC-001`, `DIR-FE-020`).
 * Outros módulos importam daqui, nunca de subpastas de `modules/cycles/ui/`.
 *
 * A lista de ciclos é o componente canônico do catálogo (`DIR-FE-022`): consome só `CycleListItem`,
 * sem saber de qual contexto é (`DIR-FE-021`). A situação usa um mapa fixo (`CYCLE_STATUS_THEME`).
 */
export { CycleList, type CycleListProps } from "./components/cycle-list";
export { CycleTable, type CycleTableProps } from "./components/cycle-table";
export {
    CycleItemActionsDrawer,
    type CycleItemActionsDrawerProps,
} from "./components/cycle-item-drawer";
export {
    HorizonNavigatorDesktop,
    HorizonNavigatorMobile,
    type HorizonNavigatorMobileProps,
    type HorizonNavigatorProps,
    type HorizonPeriodControl,
} from "./components/horizon-navigator";
export {
    CYCLE_STATUS_THEME,
    PAYMENT_LABELS,
    RECEIPT_LABELS,
    STATUS_BADGE_CLASSES,
    type CycleSettlementLabels,
    type CycleStatusTheme,
    type CycleStatusTone,
} from "./themes/cycle-status";
export type { CycleSummaryLabels } from "./components/cycle-summary/types";
export {
    CycleStatementAdaptiveConfig,
    CycleStatementDesktopView,
    CycleStatementMobileView,
    useCycleStatementDesktop,
    useCycleStatementMobile,
    type CycleStatementInput,
    type CycleStatementDesktopProps,
    type CycleStatementMobileProps,
} from "./views/cycle-statement";
export { getCardInvoiceOptionsAction } from "./actions/get-card-invoice-options.action";
