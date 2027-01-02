"use client";

import { Button } from "@/components/ui/button";
import { useWizard } from "@/components/wizard";
import { cn } from "@/lib/utils";

/** Remover o valor definido, no rodapé: discreto e longe do botão principal. */
export function ClearInvoiceAmountButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
    const { isSubmitting } = useWizard();
    return (
        <Button
            type="button"
            variant="ghost"
            aria-label="Remover valor definido"
            disabled={isSubmitting}
            onClick={onClick}
            className={cn("text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/10", className)}
        >
            {label}
        </Button>
    );
}
