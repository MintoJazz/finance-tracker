import type { CyclePaymentState } from "@/domain/cycles/core/cycle-payment-amounts";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { PaymentWording } from "../payment-wording";

export interface PaymentSituationProps {
    state: CyclePaymentState;
    total: number;
    amount: number;
    isTotalFixed: boolean;
    wording: PaymentWording;
    onSettleAll: () => void;
    onRaiseTotal: () => void;
    className?: string;
}

/** O que o pagamento faz com o ciclo, em uma linha, e o atalho para acertar o valor. */
export function PaymentSituation({ state, total, amount, isTotalFixed, wording, onSettleAll, onRaiseTotal, className }: PaymentSituationProps) {
    const settleAll = { label: wording.settleAll, onClick: onSettleAll };
    const view = {
        PARTIAL: { text: <>Fica em aberto <strong className="font-mono font-semibold tabular-nums text-foreground">{formatMoney(total - amount)}</strong></>, action: settleAll, tone: "" },
        FULL: { text: "Quita este ciclo", action: null, tone: "font-medium text-emerald-600 dark:text-emerald-400" },
        EMPTY: total > 0 ? { text: wording.empty, action: settleAll, tone: "" } : { text: "Digite o valor da conta", action: null, tone: "" },
        EXCESS: {
            text: isTotalFixed ? "Maior que o que falta" : "Maior que a conta",
            action: isTotalFixed ? settleAll : { label: "Ajustar conta", onClick: onRaiseTotal },
            tone: "text-destructive",
        },
        WHOLE: { text: "No cartão, o pagamento é do valor todo", action: null, tone: "" },
    }[state];

    return (
        <div className={cn("flex h-11 items-center justify-between gap-3 text-[13px] text-muted-foreground", className)}>
            <span role="status" className={cn("min-w-0 truncate", view.tone)}>{view.text}</span>
            {view.action && (
                <button type="button" onClick={view.action.onClick} className="h-11 shrink-0 cursor-pointer font-semibold text-foreground underline underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-ring">
                    {view.action.label}
                </button>
            )}
        </div>
    );
}
