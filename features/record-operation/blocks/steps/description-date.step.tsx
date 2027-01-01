"use client";

import * as React from "react";
import { z } from "zod";
import { DatePicker } from "@/components/form/date-picker";
import { Input } from "@/components/ui/input";
import { defineStep } from "@/components/wizard";
import { BaseSliceSchema, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { FormFieldItem } from "@/types/form.types";
import { fromDateString, toCivilString, toDateString } from "@/lib/civil-date";

export const descriptionSchema = z.object({ base: BaseSliceSchema.pick({ description: true }) });
const dateSchema = z.object({ base: BaseSliceSchema.pick({ dueDate: true }) });

/** Com `futureRefusal`, a mensagem de quem não aceita data futura, a data só vai até hoje, no dia local de quem preenche. */
export const dateStepSchema = (futureRefusal: string | null) =>
    dateSchema.refine(({ base }) => futureRefusal === null || base.dueDate <= toCivilString(new Date()), { path: ["base", "dueDate"], error: futureRefusal ?? undefined });

interface FieldTexts {
    label: string;
    className?: string;
}

export const descriptionField = ({ label, className }: FieldTexts): FormFieldItem<z.infer<typeof descriptionSchema>> => ({
    name: "base.description",
    label,
    children: (_ctx, field) => <Input value={(field.value as string | undefined) ?? ""} onChange={(event) => field.onChange(event.target.value)} placeholder="Ex: Supermercado, Aluguel, Consultoria..." autoComplete="off" className={className} />,
});

export const dateField = (futureRefusal: string | null, { label, className }: FieldTexts): FormFieldItem<z.infer<typeof dateSchema>> => ({
    name: "base.dueDate",
    label,
    children: (_ctx, field) => <DatePicker maxDate={futureRefusal === null ? undefined : new Date()} value={fromDateString(field.value as string | undefined)} onChange={(date) => field.onChange(toDateString(date) ?? "")} className={className} />,
});

/** Passo base do celular: a descrição. */
export const descriptionSteps = () => [
    defineStep<typeof descriptionSchema, PartialOperationDraft>({ id: "description", title: "Descrição", description: "Identifique brevemente esta operação.", schema: descriptionSchema, fields: [descriptionField({ label: "Descrição", className: "h-9 text-base sm:text-sm" })] }),
];

/** Passo base do celular: a data. */
export const dateSteps = (futureRefusal: string | null) => [
    defineStep<typeof dateSchema, PartialOperationDraft>({ id: "date", title: "Data", description: "Quando ocorre esta movimentação?", schema: dateStepSchema(futureRefusal), fields: [dateField(futureRefusal, { label: "Data", className: "h-9 text-sm" })] }),
];
