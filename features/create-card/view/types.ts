import type { UseFormReturn } from "react-hook-form";
import type { CreateCardInput } from "@/features/create-card/schemas/create-card.schema";

/** O modal de criação não recebe dados da page. */
export type CreateCardModalInput = Record<string, never>;

export interface CreateCardModalProps {
  isOpen: boolean;
  form: UseFormReturn<CreateCardInput>;
  onSubmit: (data: CreateCardInput) => Promise<void>;
  onClose: () => void;
  onOpenChangeComplete: (open: boolean) => void;
}
