"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Sparkles, Tags, Wallet } from "lucide-react";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import {
  WizardReviewCard,
  WizardReviewHint,
  WizardReviewRow,
  type CustomStepProps,
  type WizardStep,
} from "@/components/wizard";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import { RECURRENCE_FORM_FREQUENCY_LABELS } from "@/domain/recurrences/ui/themes/recurrence";
import { NO_AMOUNT_TEXT } from "@/domain/recurrences/ui/components/recurrence-form/amount-option";
import { describeDeadlines } from "@/domain/recurrences/ui/themes/recurrence";
import { describeClassification } from "@/domain/categories/core/describe-classification";
import { NO_CATEGORY_TEXT } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { NO_PAYMENT_METHOD_TEXT } from "@/domain/operations/ui/components/payment-method-option";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";

function NewBadge() {
  return (
    <span className="ml-1 inline-flex items-center gap-0.5 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary align-middle">
      <Sparkles className="size-2.5" />
      nova
    </span>
  );
}

export function RecurrenceReviewContent({
  data,
  options,
}: CustomStepProps<CreateRecurrenceFormValues> & { options: OperationOptions }) {
  const classification = describeClassification(data, options);
  const isExpense = data.direction !== "CREDIT";
  const Icon = isExpense ? ArrowUpRight : ArrowDownLeft;
  const deadlines = describeDeadlines(data);
  const account = data.hasPaymentMethod && options.accounts.find(({ id }) => id === data.paymentMethod?.id);

  return (
    <div className="space-y-2.5 py-0.5">
      <WizardReviewCard>
        <WizardReviewRow
          icon={
            <Icon
              className={
                isExpense ? "size-4 text-red-500" : "size-4 text-emerald-500"
              }
            />
          }
          label={isExpense ? "Despesa" : "Receita"}
          value={data.name || "Sem nome"}
          stepId="basics"
        />

        <WizardReviewRow
          icon={<Tags className="size-4" />}
          label="Categoria"
          value={
            <span className="text-sm font-semibold">
              {!data.hasCategory ? (
                NO_CATEGORY_TEXT
              ) : (
                <>
                  {classification.category ?? "—"}
                  {classification.isNewCategory && <NewBadge />}
                  <span className="mx-1 text-muted-foreground">›</span>
                  {classification.subcategory ?? "—"}
                  {classification.isNewSubcategory && <NewBadge />}
                </>
              )}
            </span>
          }
          stepId={data.hasCategory ? "category" : "basics"}
        />

        <WizardReviewRow
          label="Valor recorrente"
          value={
            data.hasAmount ? (
              <span className="text-base font-bold font-mono tabular-nums">
                {formatMoney(data.amount ?? 0)}
              </span>
            ) : (
              NO_AMOUNT_TEXT
            )
          }
          stepId="values"
        />

        <WizardReviewRow stepId="values">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">
                Frequência
              </span>
              <span className="font-semibold text-foreground">
                {data.frequency
                  ? RECURRENCE_FORM_FREQUENCY_LABELS[data.frequency]
                  : "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">
                Início
              </span>
              <span className="font-semibold text-foreground">
                {formatCivilDate(data.startDate ?? "") || "—"}
              </span>
            </div>
          </div>
        </WizardReviewRow>

        <WizardReviewRow stepId="deadlines">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">
                Vencimento
              </span>
              <span className="font-semibold text-foreground">
                {deadlines.due}
              </span>
            </div>
            {deadlines.closing && (
              <div>
                <span className="text-[11px] text-muted-foreground block font-medium">
                  Fechamento
                </span>
                <span className="font-semibold text-foreground">
                  {deadlines.closing}
                </span>
              </div>
            )}
          </div>
        </WizardReviewRow>

        <WizardReviewRow
          icon={<Wallet className="size-4" />}
          label="Meio de pagamento"
          value={account ? account.name : NO_PAYMENT_METHOD_TEXT}
          stepId={data.hasPaymentMethod ? "paymentMethod" : "basics"}
        />
      </WizardReviewCard>

      <WizardReviewHint>
        A recorrência gerará previsões automáticas conforme a frequência
        escolhida.
      </WizardReviewHint>
    </div>
  );
}

export function createRecurrenceReviewStep(
  options: OperationOptions
): WizardStep<CreateRecurrenceFormValues> {
  function Content(props: CustomStepProps<CreateRecurrenceFormValues>) {
    return <RecurrenceReviewContent {...props} options={options} />;
  }
  return {
    id: "review",
    title: "Revisão Final",
    submitText: "Confirmar e Salvar",
    component: Content,
  };
}
