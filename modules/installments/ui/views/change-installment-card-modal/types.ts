import type { EntityOption } from "@/types/entity.types";
import type { ChangeInstallmentCardValues } from "@/features/change-installment-card/schemas/change-installment-card.schema";
import type {
    InstallmentSummary,
} from "@/domain/installments/models/installment.schema";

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
