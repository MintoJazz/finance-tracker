import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CycleSummaryProps } from "@/domain/cycles/ui/components/cycle-summary/types";
import type { InvoiceBaseSlice } from "./types";

/** O que o resumo da fatura ganha com o valor definido: a ação de definir, que também o remove, e a parte não detalhada. */
export function invoiceAmountSummary({
  cycleDetail,
  amountHref,
  itemizeHref,
}: Pick<InvoiceBaseSlice, "cycleDetail" | "amountHref" | "itemizeHref">): Pick<CycleSummaryProps, "totalAction" | "breakdown"> {
  const unitemized = cycleDetail?.unitemizedAmount ?? null;
  return {
    totalAction: amountHref && (
      <Button variant="ghost" size="icon-sm" aria-label="Definir valor" title="Definir valor" nativeButton={false} render={<Link href={amountHref} scroll={false} />}>
        <Pencil />
      </Button>
    ),
    breakdown:
      unitemized === null
        ? undefined
        : {
            label: "Não detalhado",
            amount: unitemized,
            action: itemizeHref ? { label: "Detalhar", href: itemizeHref } : undefined,
          },
  };
}
