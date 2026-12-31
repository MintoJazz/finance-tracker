"use client";

import { Undo2 } from "lucide-react";
import { ErrorView } from "@/components/error-view";
import { FilterBarDesktop, TogglePill } from "@/components/filters";
import { useRowDrawer } from "@/components/side-drawer";
import type { MovementListItem, MovementTypeOption } from "@/domain/movements/models/movement-list-item.schema";
import type { Page } from "@/types/pagination.types";
import { resolveStatementFilters } from "../../components/statement-filters";
import { StatementTable, type StatementTablePaginationContext } from "../../components/statement-table";
import { StatementItemSideDrawer } from "../statement-item-drawer/desktop";
import type { StatementSectionProps } from "./types";

interface Props extends StatementSectionProps {
  data: Page<MovementListItem> | null;
  paginationContext: StatementTablePaginationContext;
  typeOptions: readonly MovementTypeOption[];
  /** Sem período quando quem usa já o fixa (ex.: o ciclo de uma fatura). */
  withDateRange?: boolean;
  /** Endereço da página do extrato, sobre a qual o lançamento abre ao lado. */
  basePath: string;
  loadingMessage?: string;
}

const getKey = (item: MovementListItem) => item.id;

/** Lançamentos no desktop: busca com etiquetas, tabela e o lançamento aberto no drawer ao lado. */
export function StatementSectionDesktop({
  data,
  paginationContext,
  typeOptions,
  withDateRange,
  basePath,
  loadingMessage,
  filters,
  activeFilterCount,
  onApplyFilters,
  onClearFilters,
  isLoading,
  error,
}: Props) {
  const drawer = useRowDrawer({ items: data?.data ?? [], getKey, basePath });

  return (
    <>
      <FilterBarDesktop
        search={filters.q}
        onSearchChange={(q) => onApplyFilters({ q })}
        searchPlaceholder="Ex: Salário, Mercado..."
        filters={resolveStatementFilters({ values: filters, typeOptions, withDateRange, onApply: onApplyFilters })}
        activeCount={activeFilterCount}
        hasAny={activeFilterCount > 0}
        clear={onClearFilters}
      >
        <TogglePill
          icon={Undo2}
          pressed={Boolean(filters.includeReversed)}
          onPressedChange={(includeReversed) => onApplyFilters({ includeReversed })}
        >
          Estornadas
        </TogglePill>
      </FilterBarDesktop>

      {error ? (
        <ErrorView title="Erro ao carregar movimentações" error={error} />
      ) : (
        <StatementTable
          data={data}
          isLoading={isLoading}
          hasFilters={activeFilterCount > 0}
          onClearFilters={onClearFilters}
          paginationContext={paginationContext}
          isRowActive={drawer.isRowOpen}
          onSelectItem={drawer.onOpen}
          loadingMessage={loadingMessage}
        />
      )}

      {drawer.item && (
        <StatementItemSideDrawer key={drawer.key} item={drawer.item} isOpen={drawer.isOpen} onClose={drawer.onClose} />
      )}
    </>
  );
}
