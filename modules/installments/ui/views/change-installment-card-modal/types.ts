import type { EntityOption } from "@/types/entity.types";
import type { ChangeInstallmentCardValues } from "@/modules/installments/models/schemas/installment-card.schema";
import type {
    InstallmentSummary,
} from "@/modules/installments/models/schemas/installment-item.schema";

export interface ChangeInstallmentCardModalInput {
    installment: InstallmentSummary;
    cards: EntityOption[];
}

export interface ChangeInstallmentCardModalProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    cards: EntityOption[];
    onSubmit: (values: ChangeInstallmentCardValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
