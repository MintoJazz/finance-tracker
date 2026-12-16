import type { UseFormReturn } from "react-hook-form";
import type { UpdateWalletFormValues } from "@/features/update-wallet/schemas/update-wallet.schema";

export interface UpdateWalletModalInput {
  id: number;
  name: string;
}

export interface UpdateWalletModalProps {
  isOpen: boolean;
  form: UseFormReturn<UpdateWalletFormValues>;
  onSubmit: (data: UpdateWalletFormValues) => Promise<void>;
  onClose: () => void;
  onOpenChangeComplete: (open: boolean) => void;
}
