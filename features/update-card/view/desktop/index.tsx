"use client";

import { SideDrawer } from "@/components/side-drawer";
import { CardForm } from "@/domain/cards/ui/components/card-form";
import type { UpdateCardModalProps } from "../types";

export default function UpdateCardModalViewDesktop({
  isOpen,
  form,
  onSubmit,
  onClose,
  onOpenChangeComplete,
}: UpdateCardModalProps) {
  return (
    <SideDrawer
      isOpen={isOpen}
      onClose={onClose}
      onOpenChangeComplete={onOpenChangeComplete}
      title="Editar Cartão"
      description="Altere o nome, limite ou dias de fechamento e vencimento do seu cartão."
      hasUnsavedChanges={form.formState.isDirty}
    >
      <CardForm
        form={form}
        onSubmit={onSubmit}
        onCancel={onClose}
        submitText="Salvar alterações"
        submitLoadingText="Salvando..."
      />
    </SideDrawer>
  );
}
