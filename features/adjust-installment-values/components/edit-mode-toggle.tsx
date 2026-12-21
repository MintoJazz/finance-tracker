import { cn } from "@/lib/utils";
import type { InstallmentValuesEditMode } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";

interface Props {
    value: InstallmentValuesEditMode;
    onChange: (mode: InstallmentValuesEditMode) => void;
    labels: { unit: string; total: string };
    className?: string;
    buttonClassName?: string;
}

/** Alterna entre digitar o valor da parcela ou o valor total. */
export function EditModeToggle({ value, onChange, labels, className, buttonClassName }: Props) {
    const options = [
        { value: "INSTALLMENT_AMOUNT", label: labels.unit },
        { value: "TOTAL_AMOUNT", label: labels.total },
    ] as const;

    return (
        <div role="radiogroup" aria-label="Modo de edição do valor" className={cn("inline-flex items-center gap-1", className)}>
            {options.map((option) => {
                const active = value === option.value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "rounded-full text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                            buttonClassName,
                            active ? "bg-muted text-foreground" : "bg-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
