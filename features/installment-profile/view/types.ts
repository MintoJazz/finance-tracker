import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { InstallmentProfileBase } from "@/features/installment-profile/hooks/use-installment-profile";
import type { InstallmentCyclesResult } from "@/features/installment-profile/schemas/search-params.schema";

export interface InstallmentProfileInput {
    installment: InstallmentSummary;
    cycles: InstallmentCyclesResult | null;
    cyclesError: string | null;
}

export type InstallmentProfileProps = InstallmentProfileBase;
