"use client";

import * as React from "react";
import { z } from "zod";
import { DatePicker } from "@/components/form/date-picker";
import { Input } from "@/components/ui/input";
import { defineStep } from "@/components/wizard";
import { BaseSliceSchema, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { fromDateString, toDateString } from "@/lib/civil-date";

const descriptionSchema = z.object({ base: BaseSliceSchema.pick({ description: true }) });
const dateSchema = z.object({ base: BaseSliceSchema.pick({ dueDate: true }) });
const detailsSchema = z.object({ base: BaseSliceSchema.pick({ description: true, dueDate: true }) });

const descriptionField = {
    name: "base.description" as never,
    label: "Descrição do lançamento",
    children: (_ctx: void, field: { value: unknown; onChange: (v: string) => void }) => (
        <Input value={(field.value as string | undefined) ?? ""} onChange={(e) => field.onChange(e.target.value)} placeholder="Ex: Supermercado, Aluguel, Consultoria..." autoComplete="off" className="h-9 text-base sm:text-sm" />
    ),
};

const dateField = (label: string) => ({
    name: "base.dueDate" as never,
    label,
    children: (_ctx: void, field: { value: unknown; onChange: (v: string) => void }) => (
        <DatePicker value={fromDateString(field.value as string | undefined)} onChange={(date) => field.onChange(toDateString(date) ?? "")} className="h-9 text-sm" />
    ),
});

type DetailsSchema = typeof detailsSchema | typeof descriptionSchema | typeof dateSchema;

/** Passo base: descrição e data, ou só a data quando uma intenção assume a descrição. Uma tela no desktop; duas no mobile. */
export function detailsSteps(viewport: "desktop" | "mobile", withDescription: boolean) {
    const date = (id: string, label: string) =>
        defineStep<DetailsSchema, PartialOperationDraft>({ id, title: "Data da Operação", description: "Quando ocorre esta movimentação?", schema: dateSchema, fields: [dateField(label)] as never });

    if (viewport === "desktop") {
        if (!withDescription) return [date("details", "Data da operação")];
        return [
            defineStep<DetailsSchema, PartialOperationDraft>({
                id: "details",
                title: "Descrição e Data",
                description: "Identifique a operação e informe quando ela ocorre.",
                schema: detailsSchema,
                fields: [descriptionField, dateField("Data da operação")] as never,
            }),
        ];
    }

    const description = defineStep<DetailsSchema, PartialOperationDraft>({ id: "details.description", title: "Descrição", description: "Identifique brevemente esta operação.", schema: descriptionSchema, fields: [{ ...descriptionField, label: "Descrição" }] as never });
    return withDescription ? [description, date("details.date", "Data")] : [date("details.date", "Data")];
}
