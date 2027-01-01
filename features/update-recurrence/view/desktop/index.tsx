"use client";

import { WizardSideDrawer } from "@/components/wizard";
import type { EditRecurrenceModalProps } from "../types";

export default function EditRecurrenceModalViewDesktop(props: EditRecurrenceModalProps) {
    return (
        <WizardSideDrawer
            {...props}
            title="Editar Recorrência"
            description="Mude o nome, a categoria padrão ou o meio de pagamento."
            pruneInactive={false}
            submitText="Salvar alterações"
        />
    );
}
