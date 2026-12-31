"use client";

import { WizardSideDrawer } from "@/components/wizard";
import type { EditRecurrenceModalProps } from "../types";

export default function EditRecurrenceModalViewDesktop(props: EditRecurrenceModalProps) {
    return (
        <WizardSideDrawer
            {...props}
            title="Editar Recorrência"
            description="Renomeie a recorrência ou altere a categoria padrão."
            submitText="Salvar alterações"
        />
    );
}
