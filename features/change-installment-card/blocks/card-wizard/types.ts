import type { EntityOption } from "@/types/entity.types";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { ChangeInstallmentCardValues } from "@/features/change-installment-card/schemas/change-installment-card.schema";

export interface CardWizardMobileProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    cards: EntityOption[];
    onSubmit: (values: ChangeInstallmentCardValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
