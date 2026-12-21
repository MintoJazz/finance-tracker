import { Calendar, ShieldCheck } from "lucide-react";
import {
    WizardReviewCard,
    WizardReviewHint,
    WizardReviewRow,
    type CustomStepProps,
    type WizardStep,
} from "@/components/wizard";
import { getCurrentDueDay, planMonthlyDueDayAdjustment } from "@/domain/installments/core/installment-deadlines-plan";
import { getOpenInstallmentsCount } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { DateChange } from "@/features/adjust-installment-deadlines/components/date-change";
import { DueDayInput } from "@/features/adjust-installment-deadlines/components/due-day-input";
import {
    AdjustMonthlyDueDaySchema,
    type AdjustMonthlyDueDayValues,
} from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";

export const deadlinesInitialData = (installment: InstallmentSummary): AdjustMonthlyDueDayValues => ({
    dueDay: getCurrentDueDay(installment),
});

/** Mobile: dia, vigência e resumo. */
export function buildDeadlinesMobileSteps(installment: InstallmentSummary): WizardStep<AdjustMonthlyDueDayValues>[] {
    const openCount = getOpenInstallmentsCount(installment);

    const ScopeContent = () => (
        <div className="flex flex-col gap-3 py-1">
            <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5">
                <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1 text-xs leading-relaxed">
                    <span className="text-sm font-medium text-foreground">Apenas parcelas em aberto</span>
                    <p className="text-muted-foreground">
                        O novo dia de vencimento será aplicado apenas nas{" "}
                        <strong className="font-medium text-foreground">
                            {openCount} {openCount === 1 ? "parcela em aberto" : "parcelas em aberto"}
                        </strong>
                        . Parcelas já consolidadas, valores e quantidade permanecem intocados.
                    </p>
                </div>
            </div>
        </div>
    );

    const ReviewContent = ({ data }: CustomStepProps<AdjustMonthlyDueDayValues>) => {
        const dueDay = Number(data.dueDay);
        const preview =
            Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31
                ? planMonthlyDueDayAdjustment({
                      nextDueDate: installment.nextDueDate,
                      endsAt: installment.endsAt,
                      openCount,
                      newDueDay: dueDay,
                  })
                : null;

        return (
            <div className="space-y-2.5 py-0.5">
                <WizardReviewCard>
                    <WizardReviewRow icon={<Calendar className="size-4" />} label="Novo vencimento" value={`Todo dia ${dueDay}`} stepId="deadlines" />

                    {preview?.previousNextDueDate && preview?.newNextDueDate && (
                        <WizardReviewRow
                            label="Próxima parcela"
                            value={<DateChange from={preview.previousNextDueDate} to={preview.newNextDueDate} />}
                            stepId="deadlines"
                        />
                    )}

                    {preview?.previousEndsAt && preview?.newEndsAt && (
                        <WizardReviewRow
                            label="Última parcela"
                            value={<DateChange from={preview.previousEndsAt} to={preview.newEndsAt} />}
                            stepId="deadlines"
                        />
                    )}

                    <WizardReviewRow
                        icon={<ShieldCheck className="size-4" />}
                        label="Vigência do ajuste"
                        value={`${openCount} ${openCount === 1 ? "parcela em aberto" : "parcelas em aberto"}`}
                        stepId="scope"
                    />
                </WizardReviewCard>

                <WizardReviewHint>Meses com menos dias ajustam automaticamente ao último dia do mês.</WizardReviewHint>
            </div>
        );
    };

    return [
        {
            id: "deadlines",
            title: "Dia de vencimento",
            schema: AdjustMonthlyDueDaySchema,
            fields: [
                {
                    name: "dueDay",
                    label: "Novo dia de vencimento (1 a 31)",
                    children: (_ctx, field) => (
                        <DueDayInput value={field.value as number} onChange={field.onChange} onBlur={field.onBlur} />
                    ),
                },
            ],
        },
        { id: "scope", title: "Vigência do ajuste", component: ScopeContent },
        { id: "review", title: "Resumo", submitText: "Salvar vencimento", component: ReviewContent },
    ];
}
