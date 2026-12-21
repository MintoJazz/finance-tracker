import type { WizardStep } from "@/components/wizard";

/** Casca do wizard: cada feature passa os próprios passos. */
export interface RecurrenceWizardProps<TValues> {
    steps: WizardStep<TValues>[];
    initialData?: Partial<TValues>;
    onSubmit: (data: TValues) => void | Promise<void>;
    onClose?: () => void;
    className?: string;
}
