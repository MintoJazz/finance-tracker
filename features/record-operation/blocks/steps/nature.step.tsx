"use client";

import * as React from "react";
import { z } from "zod";
import { EntityPicker, type EntityPickerItem } from "@/components/entity-picker";
import { defineStep, useWizard } from "@/components/wizard";
import { OperationNatureSchema, type OperationNature, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";

const ITEMS: readonly EntityPickerItem<OperationNature>[] = [
    { id: "PAY", title: "Pagar", icon: "ArrowUpRight", color: "#EF4444", keywords: ["pagar", "despesa", "saida", "debito"] },
    { id: "RECEIVE", title: "Receber", icon: "ArrowDownLeft", color: "#10B981", keywords: ["receber", "receita", "entrada", "credito"] },
];

const schema = z.object({ nature: OperationNatureSchema });

/** Receber não aceita cartão: se a conta era um, ela sai. */
export const naturePatch = ({ base }: Partial<PartialOperationDraft>, nature: OperationNature): Partial<PartialOperationDraft> => ({
    nature,
    ...(nature === "RECEIVE" && base?.accountKind === "CREDIT" && { base: { accountId: null, accountKind: null } }),
});

function NaturePicker({ value, onChange }: { value?: OperationNature; onChange: (value: OperationNature) => void }) {
    const { data, update } = useWizard<PartialOperationDraft>();

    return (
        <EntityPicker<OperationNature>
            items={ITEMS}
            value={value ?? "PAY"}
            variant="carousel"
            searchable={false}
            onChange={(next) => {
                if (!next) return;
                onChange(next);
                update(naturePatch(data, next));
            }}
        />
    );
}

/** Passo base do celular: pagar ou receber. Some quando a origem já trouxe a natureza. */
export function natureSteps() {
    return [
        defineStep<typeof schema, PartialOperationDraft>({
            id: "nature",
            title: "Tipo de Operação",
            description: "Qual é o sentido desta movimentação financeira?",
            schema,
            fields: [{ name: "nature", children: (_ctx, field) => <NaturePicker value={field.value as OperationNature | undefined} onChange={field.onChange} /> }],
        }),
    ];
}
