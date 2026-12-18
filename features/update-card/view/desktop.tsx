"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CardForm } from "@/domain/cards/ui/components/card-form";
import type { UpdateCardModalProps } from "./types";

export default function UpdateCardModalViewDesktop({
  isOpen,
  form,
  onSubmit,
  onClose,
  onOpenChangeComplete,
}: UpdateCardModalProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Cartão</DialogTitle>
          <DialogDescription>
            Altere o nome, limite ou dias de fechamento e vencimento do seu cartão.
          </DialogDescription>
        </DialogHeader>
        <CardForm
          form={form}
          onSubmit={onSubmit}
          onCancel={onClose}
          submitText="Salvar alterações"
          submitLoadingText="Salvando..."
        />
      </DialogContent>
    </Dialog>
  );
}
