"use client";

import { ErrorView } from "@/components/error-view";
import { SideDrawer, SideDrawerOverlay } from "@/components/side-drawer";
import { WizardSideDrawer, WizardSteps } from "@/components/wizard";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { IntentPills } from "../../blocks/intent-pills";
import type { RecordOperationProps } from "../../hooks/use-record-operation";

/** A operação num drawer, por cima do que estiver aberto na tela, com as etapas uma embaixo da outra e sem revisão no fim. */
export default function RecordOperationViewDesktop({ isOpen, heading, asksNature, loadError, steps, baseSteps, initialData, extensions, onSubmit, onClose, onOpenChangeComplete, onDraftChange }: RecordOperationProps) {
    const drawer = { isOpen, onClose, onOpenChangeComplete, title: heading.title, description: heading.description };

    return (
        <SideDrawerOverlay>
            {loadError ? (
                <SideDrawer {...drawer}>
                    <ErrorView title="Erro ao abrir nova operação" error={loadError} />
                </SideDrawer>
            ) : (
                <WizardSideDrawer<PartialOperationDraft> {...drawer} steps={steps} initialData={initialData} submitText={heading.submitText} pruneInactive={false} onSubmit={(draft) => onSubmit(draft)}>
                    <WizardSteps submitText={heading.submitText} onCancel={onClose}>
                        <IntentPills baseSteps={baseSteps} extensions={extensions} asksNature={asksNature} onDraftChange={onDraftChange} />
                    </WizardSteps>
                </WizardSideDrawer>
            )}
        </SideDrawerOverlay>
    );
}
