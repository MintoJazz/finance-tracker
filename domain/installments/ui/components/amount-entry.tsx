import type { ReactNode } from "react";
import { MoneyInput } from "@/components/form";
import type { InstallmentValuesEditMode } from "@/domain/installments/models/installment-values-mode.schema";
import { EditModeToggle } from "./edit-mode-toggle";

interface Props {
    mode: InstallmentValuesEditMode;
    /** O valor do modo escolhido, em centavos. */
    value: number;
    onValueChange: (value: number) => void;
    onModeChange: (mode: InstallmentValuesEditMode) => void;
    /** O que o valor digitado dá, logo abaixo. */
    children?: ReactNode;
}

/** Celular: o valor grande, centralizado, e a escolha entre "Por parcela" e "Total". */
export function AmountEntry({ mode, value, onValueChange, onModeChange, children }: Props) {
    return (
        <div className="flex flex-col items-center gap-4 py-3">
            <div className="flex w-full flex-col items-center gap-1">
                <MoneyInput
                    value={value}
                    onChange={(next) => onValueChange(next ?? 0)}
                    aria-label={mode === "INSTALLMENT_AMOUNT" ? "Valor por parcela" : "Valor total"}
                    className="w-full bg-transparent text-center font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-foreground tabular-nums"
                />
            </div>

            <EditModeToggle value={mode} onChange={onModeChange} labels={{ unit: "Por parcela", total: "Total" }} className="justify-center" buttonClassName="px-3.5 py-1.5" />

            {children && <span className="text-xs text-muted-foreground tabular-nums">{children}</span>}
        </div>
    );
}
