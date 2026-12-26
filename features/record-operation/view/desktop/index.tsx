"use client";

import { Wizard, WizardDialogLayout } from "@/components/wizard";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { OperationFrameDesktop } from "@/domain/operations/ui/frame/frame-desktop";
import { FlowFooter } from "../../blocks/flow-footer";
import type { RecordOperationProps } from "../../hooks/use-record-operation";

export default function RecordOperationViewDesktop({ isOpen, steps, initialData, extensions, onSubmit, onClose, onOpenChangeComplete, onDraftChange }: RecordOperationProps) {
    return (
        <OperationFrameDesktop open={isOpen} onClose={onClose} onOpenChangeComplete={onOpenChangeComplete}>
            <Wizard<PartialOperationDraft>
                steps={steps}
                initialData={initialData}
                onChange={({ data }) => onDraftChange(data as PartialOperationDraft)}
                onComplete={(draft) => onSubmit(draft)}
                onClose={onClose}
                className="flex min-h-0 flex-1 flex-col"
            >
                <WizardDialogLayout showBack footerExtra={<FlowFooter extensions={extensions} />} />
            </Wizard>
        </OperationFrameDesktop>
    );
}
