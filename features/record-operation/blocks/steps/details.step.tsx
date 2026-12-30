"use client";

import * as React from "react";
import { z } from "zod";
import { DatePicker } from "@/components/form/date-picker";
import { Input } from "@/components/ui/input";
import { defineStep } from "@/components/wizard";
import { BaseSliceSchema, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { fromDateString, toCivilString, toDateString } from "@/lib/civil-date";

const descriptionSchema = z.object({ base: BaseSliceSchema.pick({ description: true }) });
const dateSchema = z.object({ base: BaseSliceSchema.pick({ dueDate: true }) });
const detailsSchema = z.object({ base: BaseSliceSchema.pick({ description: true, dueDate: true }) });

/** Com `futureRefusal`, a data só vai até hoje, no dia local de quem preenche. */
const isDateAllowed = (futureRefusal: string | null) => ({ base }: { base: { dueDate: string } }) => futureRefusal === null || base.dueDate <= toCivilString(new Date());
const dateIssue = (futureRefusal: string | null) => ({ path: ["base", "dueDate"], error: futureRefusal ?? undefined });

const descriptionField = {
    name: "base.description" as never,
    label: "Descrição do lançamento",
    children: (_ctx: void, field: { value: unknown; onChange: (v: string) => void }) => (
        <Input value={(field.value as string | undefined) ?? ""} onChange={(e) => field.onChange(e.target.value)} placeholder="Ex: Supermercado, Aluguel, Consultoria..." autoComplete="off" className="h-9 text-base sm:text-sm" />
    ),
};

const dateField = (label: string, futureRefusal: string | null) => ({
    name: "base.dueDate" as never,
    label,
    children: (_ctx: void, field: { value: unknown; onChange: (v: string) => void }) => (
        <DatePicker maxDate={futureRefusal === null ? undefined : new Date()} value={fromDateString(field.value as string | undefined)} onChange={(date) => field.onChange(toDateString(date) ?? "")} className="h-9 text-sm" />
    ),
});

/** Os campos e o schema da tela que pede a descrição e a data juntas. */
export const detailsForm = (withDescription: boolean, futureRefusal: string | null) => ({
    fields: withDescription ? [descriptionField, dateField("Data da operação", futureRefusal)] : [dateField("Data da operação", futureRefusal)],
    schema: (withDescription ? detailsSchema : dateSchema).refine(isDateAllowed(futureRefusal), dateIssue(futureRefusal)),
});

type DetailsSchema = typeof descriptionSchema | typeof dateSchema;

/** Passo base do celular: a descrição e a data, uma tela cada, ou só a data quando uma intenção assume a descrição. `futureRefusal` é a mensagem de quem não aceita data futura. */
export function detailsSteps(withDescription: boolean, futureRefusal: string | null) {
    const date = defineStep<DetailsSchema, PartialOperationDraft>({
        id: "details.date",
        title: "Data da Operação",
        description: "Quando ocorre esta movimentação?",
        schema: dateSchema.refine(isDateAllowed(futureRefusal), dateIssue(futureRefusal)),
        fields: [dateField("Data", futureRefusal)] as never,
    });
    if (!withDescription) return [date];

    const description = defineStep<DetailsSchema, PartialOperationDraft>({ id: "details.description", title: "Descrição", description: "Identifique brevemente esta operação.", schema: descriptionSchema, fields: [{ ...descriptionField, label: "Descrição" }] as never });
    return [description, date];
}
