"use client";

import { Wizard, WizardDrawerLayout } from "@/components/wizard";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { OperationFrameMobile } from "@/domain/operations/ui/frame/frame-mobile";
import { FlowFooter } from "../../blocks/flow-footer";
import type { RecordOperationProps } from "../../hooks/use-record-operation";

export default function RecordOperationViewMobile({ isOpen, steps, initialData, extensions, onSubmit, onClose, onOpenChangeComplete, onDraftChange }: RecordOperationProps) {
    return (
        <OperationFrameMobile open={isOpen} onClose={onClose} onOpenChangeComplete={onOpenChangeComplete}>
            <Wizard<PartialOperationDraft>
                steps={steps}
                initialData={initialData}
                onChange={({ data }) => onDraftChange(data as PartialOperationDraft)}
                onComplete={(draft) => onSubmit(draft)}
                onClose={onClose}
                className="flex min-h-0 flex-1 flex-col"
            >
                <WizardDrawerLayout onClose={onClose} showBack footerExtra={<FlowFooter extensions={extensions} />} />
            </Wizard>
        </OperationFrameMobile>
    );
}
