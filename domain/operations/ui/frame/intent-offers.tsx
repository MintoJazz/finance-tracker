"use client";

import { Sparkles } from "lucide-react";
import { OptionPills, type PillOption } from "@/components/option-pills";

export type IntentOffer = PillOption;

/** As opções adicionais do passo atual, como pílulas: ligar ou desligar uma intenção. */
export function IntentOffers({ offers, onToggle, className }: { offers: readonly IntentOffer[]; onToggle: (key: string) => void; className?: string }) {
    return (
        <OptionPills
            options={offers}
            onSelect={onToggle}
            label="Opções:"
            labelIcon={Sparkles}
            ariaLabel="Opções adicionais do passo"
            className={className}
        />
    );
}
