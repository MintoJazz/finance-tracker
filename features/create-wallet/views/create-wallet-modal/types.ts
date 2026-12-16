import type { UseFormReturn } from "react-hook-form";
import type { CreateWalletInput } from "@/features/create-wallet/schemas/create-wallet.schema";

/** O modal de criação não recebe dados da page. */
export type CreateWalletModalInput = Record<string, never>;

export interface CreateWalletModalProps {
  isOpen: boolean;
  form: UseFormReturn<CreateWalletInput>;
  onSubmit: (data: CreateWalletInput) => Promise<void>;
  onClose: () => void;
  onOpenChangeComplete: (open: boolean) => void;
}
