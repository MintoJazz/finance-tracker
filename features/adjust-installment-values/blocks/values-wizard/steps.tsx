import { Hash, SlidersHorizontal } from "lucide-react";
import {
    WizardReviewCard,
    WizardReviewHint,
    WizardReviewRow,
    type CustomStepProps,
    type WizardStep,
} from "@/components/wizard";
import { tryPlanInstallmentValuesReconciliation } from "@/domain/installments/core/installment-values-plan";
import { MIN_INSTALLMENTS } from "@/domain/installments/models/installment-form.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { AmountStepControl } from "@/features/adjust-installment-values/components/amount-step-control";
import { CountStepControl } from "@/features/adjust-installment-values/components/count-step-control";
import type { LiveSummaryState } from "@/features/adjust-installment-values/components/live-summary";
import {
    AdjustInstallmentValuesSchema,
    type AdjustInstallmentValuesValues,
} from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import { formatCivilMonthYear, formatMoney } from "@/lib/formatters";

export function valuesInitialData(installment: InstallmentSummary): AdjustInstallmentValuesValues {
    return {
        totalInstallments: installment.totalInstallments,
        editMode: "INSTALLMENT_AMOUNT",
        installmentAmount: installment.installmentAmount,
        totalAmount: installment.totalAmount,
    };
}

export function valuesInitialSummary(installment: InstallmentSummary): LiveSummaryState {
    return {
        totalInstallments: installment.totalInstallments,
        installmentAmount: installment.installmentAmount,
        totalAmount: installment.totalAmount,
    };
}

function planFor(installment: InstallmentSummary, data: Partial<AdjustInstallmentValuesValues>) {
    const editMode = data.editMode ?? "INSTALLMENT_AMOUNT";
    return tryPlanInstallmentValuesReconciliation({
        totalInstallments: installment.totalInstallments,
        consolidatedInstallments: installment.consolidatedInstallments,
        consolidatedAmount: installment.consolidatedAmount,
        endsAt: installment.endsAt,
        newTotalInstallments: Number(data.totalInstallments ?? installment.totalInstallments),
        editMode,
        targetAmount: Number((editMode === "INSTALLMENT_AMOUNT" ? data.installmentAmount : data.totalAmount) ?? 0),
    });
}

/** Mobile: quantidade, valor e resumo; `onLiveChange` alimenta o resumo do topo. */
export function buildValuesMobileSteps(
    installment: InstallmentSummary,
    onLiveChange: (next: LiveSummaryState) => void,
): WizardStep<AdjustInstallmentValuesValues>[] {
    const minTotalInstallments = Math.max(
        installment.consolidatedInstallments,
        installment.consolidatedInstallments === 0 ? MIN_INSTALLMENTS : 1,
    );

    // A recusa do domínio aparece como erro do passo (no campo do valor da parcela).
    const reconciliationSchema = AdjustInstallmentValuesSchema.superRefine((data, ctx) => {
        const { error } = planFor(installment, data);
        if (error) ctx.addIssue({ code: "custom", path: ["installmentAmount"], message: error });
    });

    const ReviewContent = ({ data }: CustomStepProps<AdjustInstallmentValuesValues>) => {
        const { plan } = planFor(installment, data);
        if (!plan) return null;

        return (
            <div className="space-y-2.5 py-0.5">
                <WizardReviewCard>
                    <WizardReviewRow
                        icon={<Hash className="size-4" />}
                        label="Parcelas & Término"
                        value={
                            <span className="text-sm font-semibold tabular-nums">
                                {data.totalInstallments}x • até {formatCivilMonthYear(plan.newEndsAt)}
                            </span>
                        }
                        stepId="installments"
                    />

                    <WizardReviewRow
                        icon={<SlidersHorizontal className="size-4" />}
                        label={`${plan.targetOpenCount}x em aberto de`}
                        value={<span className="text-base font-bold font-mono tabular-nums">{formatMoney(plan.baseOpenAmount)}</span>}
                        stepId="amount"
                    />

                    <WizardReviewRow stepId="amount">
                        <div className="grid grid-cols-2 gap-4 text-xs">
                            <div>
                                <span className="text-[11px] text-muted-foreground block font-medium">Novo total</span>
                                <span className="font-semibold font-mono tabular-nums text-foreground">{formatMoney(plan.newTotalAmount)}</span>
                            </div>
                            <div>
                                <span className="text-[11px] text-muted-foreground block font-medium">Consolidadas</span>
                                <span className="font-semibold font-mono tabular-nums text-foreground">
                                    {plan.consolidatedCount}x ({formatMoney(installment.consolidatedAmount)})
                                </span>
                            </div>
                        </div>
                    </WizardReviewRow>
                </WizardReviewCard>

                <WizardReviewHint>
                    Válido apenas para as {plan.targetOpenCount} {plan.targetOpenCount === 1 ? "parcela em aberto" : "parcelas em aberto"}
                    {plan.consolidatedCount > 0 &&
                        ` (${plan.consolidatedCount} ${plan.consolidatedCount === 1 ? "consolidada mantida" : "consolidadas mantidas"})`}
                    {plan.addedCount > 0 && `, +${plan.addedCount} nova(s)`}
                    {plan.cancelledCount > 0 && `, -${plan.cancelledCount} cancelada(s)`}.
                    {plan.hasRemainder && <> Última parcela em aberto: {formatMoney(plan.lastOpenAmount)}.</>}
                </WizardReviewHint>
            </div>
        );
    };

    return [
        {
            id: "installments",
            title: "Parcelas",
            schema: reconciliationSchema,
            fields: [
                {
                    name: "totalInstallments",
                    children: () => (
                        <CountStepControl installment={installment} minTotalInstallments={minTotalInstallments} onLiveChange={onLiveChange} />
                    ),
                },
            ],
        },
        {
            id: "amount",
            title: "Valor",
            schema: reconciliationSchema,
            fields: [{ name: "installmentAmount", children: () => <AmountStepControl installment={installment} onLiveChange={onLiveChange} /> }],
        },
        { id: "review", title: "Resumo", submitText: "Confirmar ajuste", component: ReviewContent },
    ];
}
