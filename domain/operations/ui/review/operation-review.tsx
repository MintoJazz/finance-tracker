"use client";

import * as React from "react";
import { WizardReviewHint } from "@/components/wizard";
import type { SummaryCard } from "../../core/summary";
import { SummaryCardView } from "./summary-card-view";

/** A revisão: os cartões em ordem, cada linha editável pelo passo que a preenche. */
export function OperationReview({ cards, onEdit }: { cards: readonly SummaryCard[]; onEdit: (stepId: string) => void }) {
    return (
        <div className="space-y-3 py-0.5">
            {cards.map((card) => (
                <SummaryCardView key={card.id} card={card} onEdit={onEdit} />
            ))}
            <WizardReviewHint>Revise os dados antes de confirmar. Tudo será gravado junto: se algo falhar, nada é salvo.</WizardReviewHint>
        </div>
    );
}
