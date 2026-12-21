"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import type { InstallmentActionFormProps } from "./types";
import { useActionFormBinding } from "./use-action-form-binding";

export function InstallmentActionDrawer({
    isOpen,
    title,
    description,
    submitText = "Salvar",
    onClose,
    onOpenChangeComplete,
    children,
}: InstallmentActionFormProps) {
    const { binding, isSubmitting, isValid } = useActionFormBinding();

    return (
        <Drawer
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
            showSwipeHandle
        >
            <DrawerContent className="max-h-[90dvh] flex flex-col">
                <DrawerHeader className="text-left pb-3 border-b border-border/60">
                    <DrawerTitle>{title}</DrawerTitle>
                    <DrawerDescription>{description}</DrawerDescription>
                </DrawerHeader>

                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                    {children(binding)}
                </div>

                <DrawerFooter className="border-t border-border/60 pt-3">
                    <Button
                        type="submit"
                        form={binding.formId}
                        disabled={isSubmitting || !isValid}
                        className="w-full"
                    >
                        {isSubmitting && (
                            <Loader2 className="animate-spin" data-icon="inline-start" />
                        )}
                        {isSubmitting ? "Salvando..." : submitText}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="w-full"
                    >
                        Cancelar
                    </Button>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}

