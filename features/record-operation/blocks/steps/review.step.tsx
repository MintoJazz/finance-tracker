"use client";

import * as React from "react";
import { defineCustomStep, useWizard } from "@/components/wizard";
import type { BasePart } from "@/domain/operations/core/intents";
import { sortSummaryCards, buildBaseSummary, type BaseEditSteps, type SummaryCard } from "@/domain/operations/core/summary";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { OperationReview } from "@/domain/operations/ui/review/operation-review";

type Summaries = (draft: PartialOperationDraft, options: OperationOptions) => SummaryCard[];

type ReviewProps = { options: OperationOptions; summaries: Summaries; replaced: ReadonlySet<BasePart>; editAt: BaseEditSteps; hidesBase: boolean; stepOf: (subject: string) => string };

function Review({ options, summaries, replaced, editAt, hidesBase, stepOf }: ReviewProps) {
    const { data, goTo } = useWizard<PartialOperationDraft>();
    const cards = React.useMemo(() => sortSummaryCards([hidesBase ? null : buildBaseSummary(data, options, replaced, editAt), ...summaries(data, options)]), [data, options, summaries, replaced, editAt, hidesBase]);
    return <OperationReview cards={cards} onEdit={(subject) => goTo(stepOf(subject))} />;
}

/** Passo base: a revisão. O cartão da base é do `core`; os das intenções ativas vêm das extensões. */
export function reviewSteps(props: ReviewProps) {
    return [
        defineCustomStep<PartialOperationDraft>({
            id: "review",
            title: "Revisão da Operação",
            description: "Confira o resumo antes de confirmar o lançamento.",
            submitText: "Confirmar operação",
            component: () => <Review {...props} />,
        }),
    ];
}
