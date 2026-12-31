"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RecurrenceDialogWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/dialog";
import { SUBMIT_TEXT } from "../../blocks/steps";
import type { EditOneTimeModalProps } from "../types";

export default function EditOneTimeModalViewDesktop({ isOpen, title, onClose, onOpenChangeComplete, ...wizard }: EditOneTimeModalProps) {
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
                    <DialogDescription>Mude os dados do acordo pontual.</DialogDescription>
                </DialogHeader>
                <RecurrenceDialogWizard {...wizard} onClose={onClose} submitText={SUBMIT_TEXT} />
            </DialogContent>
        </Dialog>
    );
}
