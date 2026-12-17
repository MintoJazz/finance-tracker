import type { UseFormReturn } from "react-hook-form";
import type { WalletFormValues } from "@/domain/wallets/models/wallet.schema";

export interface WalletFormProps {
    form: UseFormReturn<WalletFormValues>;
    onSubmit: (data: WalletFormValues) => Promise<void>;
    onCancel: () => void;
    submitText?: string;
    submitLoadingText?: string;
}
