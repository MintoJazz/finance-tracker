import type { CycleDetail } from "@/domain/cycles/models/cycle-detail.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";
import type {
  MovementListItem,
  MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";
import type { Page } from "@/types/pagination.types";

/** O que a fatura recebe nos dois viewports: o ciclo e os filtros do extrato. */
export interface InvoiceBaseSlice {
  cycleDetail: CycleDetail | null;
  isLoadingDetail: boolean;
  detailError: string | null;
  onNavigate: (range: CycleRange) => void;
  filters: Partial<MovementEntryFilters>;
  activeFilterCount: number;
  applyFilters: (updates: Partial<MovementEntryFilters>) => void;
  clearFilters: () => void;
  /** Endereço da página, sobre a qual os drawers abrem. */
  basePath: string;
}

interface InvoiceQuerySlice {
  typeOptions: MovementTypeOption[];
  isLoading: boolean;
  error: string | null;
}

export interface InvoiceDesktopSlice extends InvoiceBaseSlice, InvoiceQuerySlice {
  data: Page<MovementListItem> | null;
  paginationContext: {
    setPage: (pageIndex: number) => void;
    setPageSize: (size: number) => void;
  };
}

export interface InvoiceMobileSlice extends InvoiceBaseSlice, InvoiceQuerySlice {
  items: MovementListItem[];
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: (node: HTMLDivElement | null) => void;
}
