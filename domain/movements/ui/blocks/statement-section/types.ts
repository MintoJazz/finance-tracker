import type { MovementEntryFilters } from "@/domain/movements/models/movement-entry.schema";

/** O que a seção de lançamentos recebe nos dois viewports, seja qual for a conta. */
export interface StatementSectionProps {
  filters: Partial<MovementEntryFilters>;
  activeFilterCount: number;
  onApplyFilters: (updates: Partial<MovementEntryFilters>) => void;
  onClearFilters: () => void;
  isLoading: boolean;
  error: string | null;
}
