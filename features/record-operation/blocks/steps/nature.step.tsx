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

function NaturePicker({ variant, value, onChange }: { variant: "carousel" | "grid"; value?: OperationNature; onChange: (value: OperationNature) => void }) {
    const { data, update } = useWizard<PartialOperationDraft>();

    return (
        <EntityPicker<OperationNature>
            items={ITEMS}
            value={value ?? "PAY"}
            variant={variant}
            searchable={false}
            onChange={(next) => {
                if (!next) return;
                onChange(next);
                // Receber não aceita cartão: se a conta era um, ela sai (o cartão só paga).
                const dropsCard = next === "RECEIVE" && data.base?.accountKind === "CREDIT";
                update({ nature: next, ...(dropsCard ? { base: { accountId: null as never, accountKind: "WALLET" as const } } : {}) });
            }}
        />
    );
}

/** Passo base: pagar ou receber. Some quando a origem já trouxe a natureza. */
export function natureSteps(variant: "carousel" | "grid") {
    return [
        defineStep<typeof schema, PartialOperationDraft>({
            id: "nature",
            title: "Tipo de Operação",
            description: "Qual é o sentido desta movimentação financeira?",
            schema,
            fields: [{ name: "nature", children: (_ctx, field) => <NaturePicker variant={variant} value={field.value as OperationNature | undefined} onChange={field.onChange} /> }],
        }),
    ];
}
