"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EditDialogWizard } from "../../blocks/dialog-wizard";
import type { EditOneTimeModalProps } from "../types";

export default function EditOneTimeModalViewDesktop({ isOpen, title, onClose, onOpenChangeComplete, steps, initialData, onSubmit }: EditOneTimeModalProps) {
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
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>Mude os dados do lançamento marcado.</DialogDescription>
                </DialogHeader>
                <EditDialogWizard steps={steps} initialData={initialData} onSubmit={onSubmit} onClose={onClose} />
            </DialogContent>
        </Dialog>
    );
}
