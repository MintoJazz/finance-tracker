import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import type {
  MovementListItem,
  MovementStatement,
  MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";
import type { StatementItemActionContext } from "@/features/wallet-profile/commands/types";
import type { Page } from "@/types/pagination.types";

/** Primeira página do extrato, carregada pela Server Page. */
export type StatementInitialData = MovementStatement;

/** O que o extrato recebe nos dois viewports: filtros e ações do item. */
export interface StatementBaseSlice {
  filters: Partial<MovementEntryFilters>;
  activeFilterCount: number;
  applyFilters: (updates: Partial<MovementEntryFilters>) => void;
  clearFilters: () => void;
  /** Endereço da página, sobre a qual os drawers abrem. */
  basePath: string;
  actionContext: StatementItemActionContext;
}

interface StatementQuerySlice {
  typeOptions: MovementTypeOption[];
  isLoading: boolean;
  error: string | null;
}

export interface StatementDesktopSlice extends StatementBaseSlice, StatementQuerySlice {
  data: Page<MovementListItem> | null;
  paginationContext: {
    setPage: (pageIndex: number) => void;
    setPageSize: (size: number) => void;
  };
}

export interface StatementMobileSlice extends StatementBaseSlice, StatementQuerySlice {
  items: MovementListItem[];
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: (node: HTMLDivElement | null) => void;
}
