"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { InstallmentActionFormProps } from "./types";
import { useActionFormBinding } from "./use-action-form-binding";

export function InstallmentActionDialog({
    isOpen,
    title,
    description,
    submitText = "Salvar",
    onClose,
    onOpenChangeComplete,
    className,
    children,
}: InstallmentActionFormProps) {
    const { binding, isSubmitting, isValid } = useActionFormBinding();

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <DialogContent
                className={cn(
                    "sm:max-w-lg max-h-[88dvh] flex flex-col overflow-hidden p-0 gap-0",
                    className
                )}
            >
                <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/60">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                    {children(binding)}
                </div>

                <DialogFooter className="mx-0 mb-0 flex-row justify-end gap-2 border-t border-border/60 bg-muted/30 px-5 py-3 rounded-b-xl">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        form={binding.formId}
                        disabled={isSubmitting || !isValid}
                    >
                        {isSubmitting && (
                            <Loader2 className="animate-spin" data-icon="inline-start" />
                        )}
                        {isSubmitting ? "Salvando..." : submitText}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

