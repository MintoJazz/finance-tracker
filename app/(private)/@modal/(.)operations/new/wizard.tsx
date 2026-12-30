"use client";

import { ViewContainer } from "@/components/adaptive";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationSeed } from "@/domain/operations/models/operation-seed.schema";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";
import { chooseCardInvoiceExtension } from "@/features/operation-choose-card-invoice/presentation";
import { payCycleExtension } from "@/features/operation-pay-cycle/presentation";
import { RecordOperationConfig } from "@/features/record-operation/view";
import type { ViewPort } from "@/types/adaptive.types";

/** As extensões ligadas ao assistente: uma intenção nova é uma linha aqui (e uma no registro de regras). */
const EXTENSIONS: readonly OperationExtension[] = [chooseCardInvoiceExtension as OperationExtension, payCycleExtension as OperationExtension];

interface OperationWizardProps {
    seed: OperationSeed;
    options: OperationOptions | null;
    loadError: string | null;
    initialViewport: ViewPort;
}

/** O único ponto que junta a anfitriã com as extensões; é cliente porque passa componentes por props. */
export function OperationWizard({ seed, options, loadError, initialViewport }: OperationWizardProps) {
    return <ViewContainer initialViewport={initialViewport} data={{ seed, options, loadError, extensions: EXTENSIONS }} {...RecordOperationConfig} />;
}
