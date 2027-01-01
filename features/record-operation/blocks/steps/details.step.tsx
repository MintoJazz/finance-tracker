"use client";

import * as React from "react";
import { z } from "zod";
import { OptionRows } from "@/components/option-rows";
import { useWizard, type WizardStep } from "@/components/wizard";
import { AmountOptionRow } from "@/domain/agreements/ui/components/amount-option-row";
import { NamedSubcategoryStepSchema } from "@/domain/categories/models/category-classification.schema";
import { useClassificationPatch } from "@/domain/categories/ui/blocks/category-classification/use-classification-patch";
import { categorySelectField, CategoryRow } from "@/domain/categories/ui/blocks/category-selection";
import { restoringKey } from "@/domain/operations/core/base-parts";
import { INTENT_RULES, type BasePart } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { StepComponent, StepHost } from "@/domain/operations/ui/extension.types";
import { PaymentMethodRow } from "@/domain/operations/ui/components/payment-method-picker";
import { useStepProps } from "@/domain/operations/ui/frame/screen-steps";
import { useAvailableAccounts } from "./account.step";
import { dateField, dateStepSchema } from "./description-date.step";

interface OptionalRowsProps {
    host: StepHost;
    deferred: ReadonlySet<BasePart>;
    /** As linhas das intenções oferecidas agora. */
    intentRows: readonly { key: string; Row: StepComponent }[];
}

/** O que dá para deixar como está: o que uma intenção adiou, e as escolhas de quem é oferecido agora. */
function OptionalRows({ host, deferred, intentRows }: OptionalRowsProps) {
    const { data, update } = useWizard<PartialOperationDraft>();
    const { apply } = useClassificationPatch();
    const accounts = useAvailableAccounts(host.options.accounts);
    const stepProps = useStepProps(host);

    const isIncome = data.nature === "RECEIVE";
    const fallback = isIncome ? "Escolher ao receber" : "Escolher ao pagar";
    const keyOf = (part: BasePart) => restoringKey(data, part, INTENT_RULES);
    const isSet = (part: BasePart) => (data.intents as Record<string, unknown> | undefined)?.[keyOf(part) ?? ""] != null;
    /** Preencher a parte adiada a traz de volta; limpar a devolve para depois. */
    const save = (part: BasePart, isFilled: boolean, patch: Partial<PartialOperationDraft> = {}) => {
        const key = keyOf(part);
        update({ ...patch, ...(key && { intents: { [key]: isFilled ? {} : null } }) });
    };

    const { accountId, accountKind, amount = 0 } = data.base ?? {};

    return (
        <OptionRows>
            {deferred.has("amount") && <AmountOptionRow label="Valor" isIncome={isIncome} value={isSet("amount") ? amount : 0} onChange={(next) => save("amount", next > 0, { base: { amount: next } })} />}
            {deferred.has("account") && (
                <PaymentMethodRow
                    accounts={accounts}
                    label={isIncome ? "Carteira" : "Meio de pagamento"}
                    fallback={fallback}
                    value={isSet("account") && accountId && accountKind ? { id: accountId, kind: accountKind } : null}
                    onChange={(method) => save("account", method !== null, { base: { accountId: method?.id ?? null, accountKind: method?.kind ?? null } })}
                />
            )}
            {deferred.has("classification") && (
                <CategoryRow
                    options={host.options}
                    searchTokens={host.searchTokens}
                    fallback={fallback}
                    isSet={isSet("classification")}
                    onChange={(patch, isFilled) => {
                        apply(patch);
                        save("classification", isFilled);
                    }}
                />
            )}
            {intentRows.map(({ key, Row }) => (
                <Row key={key} {...stepProps} />
            ))}
        </OptionRows>
    );
}

const anything = z.looseObject({});

interface DetailsOptions extends OptionalRowsProps {
    asksCategory: boolean;
    futureRefusal: string | null;
}

/** Computador, última etapa: quando, a categoria e o que é opcional. Com algo adiado, é uma previsão. */
export function detailsSteps({ asksCategory, futureRefusal, ...rows }: DetailsOptions): WizardStep<PartialOperationDraft>[] {
    const { host, deferred, intentRows } = rows;
    const isForecast = deferred.size > 0;

    return [
        {
            id: "details",
            title: isForecast ? "Previsão" : "Detalhes",
            schema: dateStepSchema(futureRefusal).and(asksCategory ? NamedSubcategoryStepSchema : anything),
            fields: [
                dateField(futureRefusal, { label: isForecast ? "Data prevista" : "Data" }),
                ...(asksCategory ? [categorySelectField(host)] : []),
                ...(isForecast || intentRows.length > 0 ? [{ name: "intents", render: () => <OptionalRows {...rows} /> }] : []),
            ],
        },
    ];
}
