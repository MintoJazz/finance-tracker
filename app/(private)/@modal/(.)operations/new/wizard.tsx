"use client";

import { ViewContainer } from "@/components/adaptive";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationSeed } from "@/domain/operations/models/operation-seed.schema";
import type { OperationBaseView, OperationExtension } from "@/domain/operations/ui/extension.types";
import { alreadyInInvoiceTotalExtension } from "@/features/operation-already-in-invoice-total/presentation";
import { chooseCardInvoiceExtension } from "@/features/operation-choose-card-invoice/presentation";
import { classifyOneTimeExtension, createOneTimeExtension, setOneTimeAmountExtension, suggestPaymentMethodExtension } from "@/features/operation-create-one-time/presentation";
import { payCycleBaseView } from "@/features/operation-pay-cycle/presentation";
import { styleNewCategoryExtension } from "@/features/operation-style-category/presentation";
import { RecordOperationConfig } from "@/features/record-operation/view";
import type { ViewPort } from "@/types/adaptive.types";

/**
 * As extensões ligadas ao assistente: uma intenção nova é uma linha aqui (e uma no registro de regras). A ordem é a
 * das pílulas: a de cor e ícone vem antes porque surge no meio da etapa e, no celular, as últimas ficam fora da tela.
 */
const EXTENSIONS: readonly OperationExtension[] = [
    styleNewCategoryExtension as OperationExtension,
    chooseCardInvoiceExtension as OperationExtension,
    alreadyInInvoiceTotalExtension as OperationExtension,
    createOneTimeExtension as OperationExtension,
    classifyOneTimeExtension as OperationExtension,
    setOneTimeAmountExtension as OperationExtension,
    suggestPaymentMethodExtension as OperationExtension,
];

/** As bases além do lançamento simples, que é da anfitriã. */
const BASES: readonly OperationBaseView[] = [payCycleBaseView as OperationBaseView];

interface OperationWizardProps {
    seed: OperationSeed;
    options: OperationOptions | null;
    loadError: string | null;
    initialViewport: ViewPort;
}

/** O único ponto que junta a anfitriã com as extensões; é cliente porque passa componentes por props. */
export function OperationWizard({ seed, options, loadError, initialViewport }: OperationWizardProps) {
    return <ViewContainer initialViewport={initialViewport} data={{ seed, options, loadError, bases: BASES, extensions: EXTENSIONS }} {...RecordOperationConfig} />;
}
