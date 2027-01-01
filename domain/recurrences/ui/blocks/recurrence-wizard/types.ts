import type { ReactNode } from "react";
import type { WizardStep } from "@/components/wizard";

/** Casca do wizard: cada feature passa os próprios passos. */
export interface RecurrenceWizardProps<TValues> {
    steps: WizardStep<TValues>[];
    initialData?: Partial<TValues>;
    onSubmit: (data: TValues) => void | Promise<void>;
    onClose?: () => void;
    /** Acima do botão de continuar: as opções da tela. */
    footerExtra?: ReactNode;
    className?: string;
}
