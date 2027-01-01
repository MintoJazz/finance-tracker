"use client";

import { WizardSideDrawer } from "@/components/wizard";
import type { CreateRecurrenceModalProps } from "../types";

export default function CreateRecurrenceModalViewDesktop(props: CreateRecurrenceModalProps) {
    return (
        <WizardSideDrawer
            {...props}
            title="Nova Recorrência"
            description="Cadastre um compromisso financeiro recorrente para acompanhar pagamentos e projeções."
            pruneInactive={false}
            submitText="Criar recorrência"
        />
    );
}
