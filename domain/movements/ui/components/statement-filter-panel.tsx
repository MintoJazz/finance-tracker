import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MovementTypeOption } from "@/domain/movements/models/movement-list-item.schema";
import { MovementFilter, type MovementFilterValues } from "./movement-filter";

interface Props {
  title: string;
  /** Sem período quando quem usa já o fixa (ex.: o ciclo de uma fatura). */
  withDateRange?: boolean;
  filters: MovementFilterValues;
  activeFilterCount: number;
  typeOptions: readonly MovementTypeOption[];
  onApply: (updates: Partial<MovementFilterValues>) => void;
  onClear: () => void;
}

/** Filtros do extrato no desktop, para dentro do card de perfil. */
export function StatementFilterPanel({
  title,
  withDateRange = false,
  filters,
  activeFilterCount,
  typeOptions,
  onApply,
  onClear,
}: Props) {
  return (
    <>
      <div className="border-t border-border/40 mx-4 sm:mx-4.5" />

      <div className="px-4 sm:px-4.5 pb-4 pt-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {title}
          </span>
          {activeFilterCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 -mr-1"
            >
              <X className="size-3" />
              Limpar filtros
            </Button>
          )}
        </div>
        <MovementFilter values={filters} onChange={onApply} onReset={onClear} typeOptions={typeOptions}>
          <MovementFilter.Direction />
          {withDateRange && <MovementFilter.DateRange />}
          <MovementFilter.Types />
        </MovementFilter>
      </div>
    </>
  );
}
