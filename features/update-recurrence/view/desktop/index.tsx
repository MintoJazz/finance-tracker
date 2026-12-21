"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RecurrenceDialogWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/dialog";
import type { EditRecurrenceModalProps } from "../types";

export default function EditRecurrenceModalViewDesktop({ isOpen, onClose, onOpenChangeComplete, ...wizard }: EditRecurrenceModalProps) {
    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <DialogContent className="sm:max-w-xl max-h-[88dvh] flex flex-col overflow-hidden p-5 gap-0">
                <DialogHeader className="sr-only">
                    <DialogTitle>Editar Recorrência</DialogTitle>
                    <DialogDescription>
                        Renomeie a recorrência ou altere a categoria padrão.
                    </DialogDescription>
                </DialogHeader>
                <RecurrenceDialogWizard {...wizard} onClose={onClose} submitText="Salvar alterações" />
            </DialogContent>
        </Dialog>
    );
}
