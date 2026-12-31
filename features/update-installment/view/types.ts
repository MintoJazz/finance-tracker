import type { UpdateInstallmentValues } from "@/features/update-installment/schemas/update-installment.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";

export interface EditInstallmentModalInput {
    installment: InstallmentSummary;
    /** Carteiras oferecidas no mês a mês; vazio quando é pago na fatura. */
    wallets: AccountOption[];
}

export interface EditInstallmentModalProps {
    isOpen: boolean;
    installment: InstallmentSummary;
    /** Carteiras oferecidas no mês a mês; vazio quando é pago na fatura. */
    wallets: AccountOption[];
    onSubmit: (values: UpdateInstallmentValues) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
}
