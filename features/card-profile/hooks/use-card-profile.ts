"use client";

import { useMemo } from "react";
import { useBreadcrumbLabel } from "@/components/header";
import { ARCHIVE_CARD_MESSAGES, RESTORE_CARD_MESSAGES } from "@/domain/cards/ui/messages";
import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import { invoiceAdjustmentDay } from "@/domain/cycles/core/plan-invoice-amount";
import { invoiceAmountHref } from "@/domain/cycles/ui/href";
import { CLEAR_INVOICE_AMOUNT_MESSAGES } from "@/domain/cycles/ui/messages";
import { clearInvoiceAmountAction } from "@/features/define-invoice-amount/actions/clear-invoice-amount.action";
import { operationHref } from "@/domain/operations/ui/href";
import { toCivilString } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";
import { archiveCardAction } from "@/features/archive-card/actions/archive-card.action";
import type { InvoiceBaseSlice } from "@/features/card-profile/blocks/invoice/types";
import type { CardProfileCommandContext } from "@/features/card-profile/commands/types";
import { useStatementFilters } from "@/features/card-profile/hooks/use-statement-filters";
import type { CardProfileInput } from "@/features/card-profile/view/types";
import { restoreCardAction } from "@/features/restore-card/actions/restore-card.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { cardHref } from "@/lib/routes";

const archive = (card: CardDetails) => archiveCardAction({ id: card.id });
const restore = (card: CardDetails) => restoreCardAction({ id: card.id });
type InvoiceTarget = { cardId: number; from: string; name: string };
const clearAmount = ({ cardId, from }: InvoiceTarget) => clearInvoiceAmountAction({ cardId, from });

/**
 * O que desktop e mobile têm em comum. Perfil, ciclo e primeira página vêm da Server Page:
 * depois de uma escrita, o `revalidatePath` da action entrega os novos por props.
 */
export function useCardProfile({ profile, initialDetail }: CardProfileInput) {
  const modalHref = useModalHref();
  const basePath = cardHref(profile.id);
  useBreadcrumbLabel("cardProfile", profile.name);

  const {
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    paginationContext,
    isPending,
    navigateCycle,
    isLoadingCycle,
  } = useStatementFilters({ basePath });

  const { context: archiveContext, open: onArchive } = useConfirmAction<CardDetails>({
    action: archive,
    messages: ARCHIVE_CARD_MESSAGES,
  });
  const { context: restoreContext, open: onRestore } = useConfirmAction<CardDetails>({
    action: restore,
    messages: RESTORE_CARD_MESSAGES,
  });

  const { context: clearAmountContext, open: openClearAmount } = useConfirmAction<InvoiceTarget>({
    action: clearAmount,
    messages: CLEAR_INVOICE_AMOUNT_MESSAGES,
  });
  // Cartão arquivado não se altera (DIR-DOM-010).
  const editable = initialDetail?.canDefineAmount && !profile.isArchived ? initialDetail : null;

  const commandContext = useMemo<CardProfileCommandContext>(
    () => ({
      item: profile,
      editHref: (card) => modalHref(`${cardHref(card.id)}/edit`),
      adjustLimitHref: (card) => modalHref(`${cardHref(card.id)}/adjust-limit`),
      adjustDeadlinesHref: (card) => modalHref(`${cardHref(card.id)}/adjust-deadlines`),
      onArchive,
      onRestore,
    }),
    [profile, modalHref, onArchive, onRestore],
  );

  const invoice: InvoiceBaseSlice = {
    cycleDetail: initialDetail,
    amountHref: editable && invoiceAmountHref(profile.id, editable.from),
    itemizeHref:
      editable && (editable.unitemizedAmount ?? 0) > 0
        ? operationHref({
            nature: "PAY",
            accountId: profile.id,
            accountKind: "CREDIT",
            dueDate: invoiceAdjustmentDay(editable.to, toCivilString(new Date())),
            intents: [
              { key: "CHOOSE_CARD_INVOICE", slice: { from: editable.from, to: editable.to, dueDate: editable.dueDate, label: editable.label } },
              { key: "ALREADY_IN_INVOICE_TOTAL", slice: {} },
            ],
          })
        : null,
    onClearAmount:
      editable && editable.unitemizedAmount !== null
        ? () =>
            openClearAmount({
              cardId: profile.id,
              from: editable.from,
              name: `${profile.name} (venc. ${formatCivilDate(editable.dueDate)})`,
            })
        : null,
    isLoadingDetail: isLoadingCycle,
    detailError: initialDetail ? null : "Erro ao carregar detalhes do ciclo.",
    onNavigate: navigateCycle,
    filters,
    activeFilterCount,
    applyFilters,
    clearFilters,
    basePath,
  };

  return {
    profile,
    invoice,
    navigation: { paginationContext, isPending },
    commandContext,
    archiveContext,
    restoreContext,
    clearAmountContext,
  };
}

export type CardProfileBase = ReturnType<typeof useCardProfile>;
