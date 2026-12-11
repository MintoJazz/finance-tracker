import { Page } from "@/types/pagination.types";
import { CycleRange } from "@/modules/cycles/models/cycle-primitives.schema";
import { CycleDetail } from "@/modules/cycles/models/cycle-detail.schema";
import type { MovementEntryFilters } from "@/modules/movements/models/movement-entry.schema";
import type { CycleSummaryLabels } from "@/modules/cycles/ui/components/cycle-summary/types";
import type {
    MovementListItem,
    MovementStatement,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import type { DataTableRowAction } from "@/components/data-table";

export interface CycleStatementInput<TContext = unknown> {
    balanceId: number;
    range?: CycleRange;
    /** Vocabulário do resumo, definido por quem usa a tela (ex.: "Total da fatura" no cartão). */
    summaryLabels: CycleSummaryLabels;
    initialDetail?: CycleDetail | null;
    initialMovements?: MovementStatement | null;
    onNavigateCycle?: (range: CycleRange) => void;
    onOpenFilters?: () => void; // Disparo para a viewport pai abrir o drawer no mobile!
    rowActions?: DataTableRowAction<MovementListItem, TContext>[];
    actionContext?: TContext;
    onSelectItem?: (item: MovementListItem) => void;
}

export interface CycleStatementDesktopProps<TContext = unknown> {
    cycleDetail: CycleDetail | null;
    isLoadingDetail: boolean;
    detailError: string | null;
    movementsData: Page<MovementListItem> | null;
    typeOptions: MovementTypeOption[];
    isLoadingMovements: boolean;
    movementsError: string | null;
    filters: MovementEntryFilters;
    activeFilterCount: number;
    applyFilters: (newFilters: Partial<MovementEntryFilters>) => void;
    clearFilters: () => void;
    onNavigate: (range: CycleRange) => void;
    paginationContext: {
        setPage: (pageIndex: number) => void;
        setPageSize: (size: number) => void;
    };
    summaryLabels: CycleSummaryLabels;
    rowActions?: DataTableRowAction<MovementListItem, TContext>[];
    actionContext?: TContext;
}

export interface CycleStatementMobileProps {
    cycleDetail: CycleDetail | null;
    isLoadingDetail: boolean;
    detailError: string | null;
    items: MovementListItem[];
    typeOptions: MovementTypeOption[];
    total: number;
    hasMore: boolean;
    isLoadingMovements: boolean;
    isLoadingMore: boolean;
    movementsError: string | null;
    filters: MovementEntryFilters;
    activeFilterCount: number;
    applyFilters: (newFilters: Partial<MovementEntryFilters>) => void;
    clearFilters: () => void;
    onNavigate: (range: CycleRange) => void;
    onOpenFilters?: () => void; // Repassado para o botão de filtros da toolbar mobile
    sentinelRef?: (node: HTMLDivElement | null) => void;
    summaryLabels: CycleSummaryLabels;
    onSelectItem?: (item: MovementListItem) => void;
}

