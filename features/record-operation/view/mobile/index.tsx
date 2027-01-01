"use client";

import { Wizard, WizardDrawerLayout } from "@/components/wizard";
import { ErrorView } from "@/components/error-view";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { OperationFrameMobile } from "@/domain/operations/ui/frame/frame-mobile";
import { FlowFooter } from "../../blocks/flow-footer";
import type { RecordOperationProps } from "../../hooks/use-record-operation";

export default function RecordOperationViewMobile({ isOpen, loadError, steps, baseSteps, initialData, extensions, onSubmit, onClose, onOpenChangeComplete, onDraftChange }: RecordOperationProps) {
    return (
        <OperationFrameMobile open={isOpen} onClose={onClose} onOpenChangeComplete={onOpenChangeComplete}>
            {loadError ? (
                <ErrorView title="Erro ao abrir nova operação" error={loadError} />
            ) : (
                <Wizard<PartialOperationDraft>
                    steps={steps}
                    initialData={initialData}
                    onComplete={(draft) => onSubmit(draft)}
                    onClose={onClose}
                    // A tela de cor e ícone pode não existir, e o nome da categoria nova continua valendo.
                    pruneInactive={false}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <WizardDrawerLayout onClose={onClose} showBack footerExtra={<FlowFooter baseSteps={baseSteps} extensions={extensions} onDraftChange={onDraftChange} />} />
                </Wizard>
            )}
        </OperationFrameMobile>
    );
}
