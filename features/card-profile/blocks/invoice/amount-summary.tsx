import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CycleSummaryProps } from "@/domain/cycles/ui/components/cycle-summary/types";
import type { InvoiceBaseSlice } from "./types";

/** O que o resumo da fatura ganha com o valor definido: a ação de definir e a parte não detalhada. */
export function invoiceAmountSummary({
  cycleDetail,
  amountHref,
  itemizeHref,
  onClearAmount,
}: Pick<InvoiceBaseSlice, "cycleDetail" | "amountHref" | "itemizeHref" | "onClearAmount">): Pick<CycleSummaryProps, "totalAction" | "breakdown"> {
  const unitemized = cycleDetail?.unitemizedAmount ?? null;
  return {
    totalAction: amountHref && (
      <Button variant="outline" size="sm" nativeButton={false} render={<Link href={amountHref} scroll={false} />}>
        <Pencil data-icon="inline-start" />
        Definir valor
      </Button>
    ),
    breakdown:
      unitemized === null
        ? undefined
        : {
            label: "Não detalhado",
            amount: unitemized,
            action: onClearAmount && (
              <>
                {itemizeHref && (
                  <Button variant="ghost" size="xs" nativeButton={false} render={<Link href={itemizeHref} scroll={false} />}>
                    Detalhar
                  </Button>
                )}
                <Button variant="ghost" size="xs" onClick={onClearAmount}>
                  Remover
                </Button>
              </>
            ),
          },
  };
}
