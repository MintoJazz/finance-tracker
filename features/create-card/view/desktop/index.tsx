"use client";

import { SideDrawer } from "@/components/side-drawer";
import { CardForm } from "@/domain/cards/ui/components/card-form";
import type { CreateCardModalProps } from "../types";

export default function CreateCardModalViewDesktop({
  isOpen,
  form,
  onSubmit,
  onClose,
  onOpenChangeComplete,
}: CreateCardModalProps) {
  return (
    <SideDrawer
      isOpen={isOpen}
      onClose={onClose}
      onOpenChangeComplete={onOpenChangeComplete}
      title="Novo Cartão"
      description="Cadastre um cartão de crédito para acompanhar limites, faturas e lançamentos."
      hasUnsavedChanges={form.formState.isDirty}
    >
      <CardForm
        form={form}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </SideDrawer>
  );
}
