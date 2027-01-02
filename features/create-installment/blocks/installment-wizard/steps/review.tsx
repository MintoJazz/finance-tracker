"use client";

import * as React from "react";
import { CalendarClock, CreditCard, Sparkles, Tags, Wallet } from "lucide-react";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import {
  WizardReviewCard,
  WizardReviewHint,
  WizardReviewRow,
  type CustomStepProps,
  type WizardStep,
} from "@/components/wizard";
import { paymentMethodOf, type InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { NO_CATEGORY_TEXT } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { ALREADY_IN_TOTAL_OPTION } from "@/domain/cycles/ui/components/already-in-total-option";
import { canBeInInvoiceTotal } from "@/features/create-installment/components/in-invoice-total";
import { NO_PAYMENT_METHOD_TEXT } from "@/domain/operations/ui/components/payment-method-option";
import { describeClassification } from "@/domain/categories/core/describe-classification";
import { resolveTotalAmount } from "@/domain/installments/core/installment-amount-mode";
import { firstInvoiceOf } from "@/domain/installments/models/installment-form.schema";
import { installmentTypeFor } from "@/domain/installments/core/installment-status";
import {
  computeInstallmentAmount,
  computeLastInstallmentAmount,
  computeLastInstallmentDate,
} from "@/domain/installments/core/installment-split";

function NewBadge() {
  return (
    <span className="ml-1 inline-flex items-center gap-0.5 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary align-middle">
      <Sparkles className="size-2.5" />
      nova
    </span>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <span className="text-[11px] text-muted-foreground block font-medium">
        {label}
      </span>
      <span className="font-semibold text-foreground">{value}</span>
    </div>
  );
}

export function InstallmentReviewContent({
  data,
  options,
}: CustomStepProps<InstallmentFormValues> & { options: InstallmentFormOptions }) {
  const classification = describeClassification(data, options);
  const paymentMethod = paymentMethodOf(data);
  const isInvoice = installmentTypeFor(paymentMethod) === "INVOICE";
  const account = options.accounts.find(({ id }) => id === paymentMethod?.id);
  const hasCategory = isInvoice || Boolean(data.hasCategory);
  const totalAmount = resolveTotalAmount(data);
  const installmentAmount = computeInstallmentAmount(
    totalAmount,
    data.totalInstallments
  );
  const lastAmount = computeLastInstallmentAmount(
    totalAmount,
    data.totalInstallments
  );
  const lastDate = computeLastInstallmentDate(
    data.purchaseDate,
    data.totalInstallments
  );

  return (
    <div className="space-y-2.5 py-0.5">
      <WizardReviewCard>
        <WizardReviewRow
          icon={
            isInvoice ? (
              <CreditCard className="size-4" />
            ) : (
              <CalendarClock className="size-4" />
            )
          }
          label={isInvoice ? "Fatura do cartão" : "Mês a mês"}
          value={data.name || "Sem nome"}
          stepId="basics"
        />

        <WizardReviewRow
          icon={<Tags className="size-4" />}
          label="Categoria"
          value={
            <span className="text-sm font-semibold">
              {!hasCategory ? (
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
          stepId={hasCategory ? "category" : "basics"}
        />

        <WizardReviewRow
          label={`${data.totalInstallments ?? 0}x de`}
          value={
            <span className="text-base font-bold font-mono tabular-nums">
              {formatMoney(installmentAmount)}
            </span>
          }
          stepId="amount"
        />

        <WizardReviewRow stepId="installments">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <Stat label="Valor total" value={formatMoney(totalAmount)} />
            <Stat label="Parcelas" value={data.totalInstallments ?? "—"} />
          </div>
        </WizardReviewRow>

        <WizardReviewRow
          icon={isInvoice ? <CreditCard className="size-4" /> : <Wallet className="size-4" />}
          label="Meio de pagamento"
          value={account?.name ?? NO_PAYMENT_METHOD_TEXT}
          stepId={paymentMethod ? "paymentMethod" : "basics"}
        />

        {isInvoice ? (
          <>
            <WizardReviewRow
              label="Data da compra"
              value={(data.purchaseDate && formatCivilDate(data.purchaseDate)) || "—"}
              stepId="date"
            />
            <WizardReviewRow
              label="Fatura da 1ª parcela"
              value={firstInvoiceOf(data)?.label ?? "Pela data da compra"}
              stepId="firstInvoice"
            />
            {data.inInvoiceTotal && canBeInInvoiceTotal(data, options) && (
              <WizardReviewRow label={ALREADY_IN_TOTAL_OPTION.label} value="Sim, não soma" stepId="firstInvoice" />
            )}
          </>
        ) : (
          <WizardReviewRow stepId="date">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <Stat
                label="1ª parcela"
                value={(data.purchaseDate && formatCivilDate(data.purchaseDate)) || "—"}
              />
              <Stat
                label="Última parcela"
                value={(lastDate && formatCivilDate(lastDate)) || "—"}
              />
            </div>
          </WizardReviewRow>
        )}
      </WizardReviewCard>

      <WizardReviewHint>
        {isInvoice
          ? "Entra uma parcela em cada fatura, a partir da primeira."
          : "As parcelas serão geradas mês a mês a partir da data informada."}
        {lastAmount !== installmentAmount && (
          <>
            {" "}
            A última parcela ({formatMoney(lastAmount)}) absorve o resto da
            divisão.
          </>
        )}
      </WizardReviewHint>
    </div>
  );
}

export function createInstallmentReviewStep(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues> {
  function Content(props: CustomStepProps<InstallmentFormValues>) {
    return <InstallmentReviewContent {...props} options={options} />;
  }
  return {
    id: "review",
    title: "Revisão Final",
    submitText: "Confirmar e Salvar",
    component: Content,
  };
}
