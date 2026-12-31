"use client";

import { Loader2 } from "lucide-react";
import { SideDrawer } from "@/components/side-drawer";
import { Button } from "@/components/ui/button";
import type { InstallmentActionFormProps } from "./types";
import { useActionFormBinding } from "./use-action-form-binding";

/** Ação sobre o parcelamento no drawer lateral do desktop (`DIR-FE-033`). */
export function InstallmentActionSideDrawer({
    isOpen,
    title,
    description,
    submitText = "Salvar",
    onClose,
    onOpenChangeComplete,
    children,
}: InstallmentActionFormProps) {
    const { binding, isSubmitting, isValid, isDirty } = useActionFormBinding();

    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            title={title}
            description={description}
            hasUnsavedChanges={isDirty}
        >
            {children(binding)}
            <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                    Cancelar
                </Button>
                <Button type="submit" form={binding.formId} disabled={isSubmitting || !isValid}>
                    {isSubmitting && <Loader2 className="animate-spin" data-icon="inline-start" />}
                    {isSubmitting ? "Salvando..." : submitText}
                </Button>
            </div>
        </SideDrawer>
    );
}
