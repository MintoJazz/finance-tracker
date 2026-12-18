import type { UseFormReturn } from "react-hook-form";
import type { UpdateCardFormValues } from "@/features/update-card/schemas/update-card.schema";

export type UpdateCardModalInput = UpdateCardFormValues & { id: number };

export interface UpdateCardModalProps {
  isOpen: boolean;
  form: UseFormReturn<UpdateCardFormValues>;
  onSubmit: (data: UpdateCardFormValues) => Promise<void>;
  onClose: () => void;
  onOpenChangeComplete: (open: boolean) => void;
}
