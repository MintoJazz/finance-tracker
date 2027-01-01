import { Layers, Sparkles, Tags } from "lucide-react";
import { z } from "zod";
import {
    WizardReviewCard,
    WizardReviewHint,
    WizardReviewRow,
    type CustomStepProps,
    type WizardStep,
} from "@/components/wizard";
import { describeClassification } from "@/domain/categories/core/describe-classification";
import { resolveCategorySelection } from "@/domain/categories/core/resolve-category-selection";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { getOpenInstallmentsCount } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { classificationMobileSteps } from "@/domain/categories/ui/blocks/category-classification/generic-classification";
import { categorySelectField } from "@/domain/categories/ui/blocks/category-selection";
import { ScopeControl } from "@/features/change-installment-category/components/scope-control";
import {
    ChangeInstallmentCategoryMainStepSchema,
    InstallmentCategoryScopeSchema,
    type ChangeInstallmentCategoryValues,
    type InstallmentCategoryScope,
} from "@/features/change-installment-category/schemas/change-installment-category.schema";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";

type Step = WizardStep<ChangeInstallmentCategoryValues>;

const ScopeStepSchema = z.object({ scope: InstallmentCategoryScopeSchema });

export function categoryInitialData(installment: InstallmentSummary, options: CategoryOptions): ChangeInstallmentCategoryValues {
    const selection = resolveCategorySelection(installment.category?.id ?? null, options);
    return {
        categoryId: selection.categoryId,
        newCategory: null,
        subcategoryId: selection.subcategoryId,
        newSubcategory: null,
        scope: getOpenInstallmentsCount(installment) > 0 ? "OPEN_ONLY" : "ALL",
    };
}

/** O parcelamento que ficou sem categoria recebe a primeira: não há o que trocar nem parcela já classificada. */
export function categoryTexts({ name, category }: InstallmentSummary) {
    return category
        ? { title: "Trocar categoria", description: `Escolha a nova categoria para "${name}" e defina o escopo.`, submit: "Confirmar troca" }
        : { title: "Escolher categoria", description: `Escolha a categoria de "${name}". Ela vale para todas as parcelas.`, submit: "Confirmar categoria" };
}

function NewBadge() {
    return (
        <span className="ml-1 inline-flex items-center gap-0.5 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary align-middle">
            <Sparkles className="size-2.5" />
            nova
        </span>
    );
}

/** Desktop: categoria e escopo numa tela; criar uma categoria é um painel por cima dela. */
export function buildCategoryDesktopSteps(installment: InstallmentSummary, options: CategoryOptions): Step[] {
    const openCount = getOpenInstallmentsCount(installment);
    const defaultScope: InstallmentCategoryScope = openCount > 0 ? "OPEN_ONLY" : "ALL";

    return [
        {
            id: "main",
            title: categoryTexts(installment).title,
            description: categoryTexts(installment).description,
            schema: ChangeInstallmentCategoryMainStepSchema,
            fields: [
                categorySelectField({ options, searchTokens: translateIconSearchAction }),
                {
                    name: "scope",
                    label: "Escopo da alteração",
                    hidden: () => !installment.category,
                    children: (_ctx, field) => (
                        <ScopeControl
                            variant="dialog"
                            value={(field.value as InstallmentCategoryScope) ?? defaultScope}
                            onChange={field.onChange}
                            openCount={openCount}
                            totalInstallments={installment.totalInstallments}
                        />
                    ),
                },
            ],
        },
    ];
}

/** Mobile: um assunto por tela, com o resumo no fim. */
export function buildCategoryMobileSteps(installment: InstallmentSummary, options: CategoryOptions): Step[] {
    const openCount = getOpenInstallmentsCount(installment);

    const ReviewContent = ({ data }: CustomStepProps<ChangeInstallmentCategoryValues>) => {
        const classification = describeClassification(data, options);
        const isAll = data.scope === "ALL";
        const affected = isAll ? installment.totalInstallments : openCount;

        return (
            <div className="space-y-2.5 py-0.5">
                <WizardReviewCard>
                    <WizardReviewRow
                        icon={<Tags className="size-4" />}
                        label={installment.category ? "Nova categoria" : "Categoria"}
                        value={
                            <span className="text-sm font-semibold">
                                {classification.category ?? "—"}
                                {classification.isNewCategory && <NewBadge />}
                                <span className="mx-1 text-muted-foreground">›</span>
                                {classification.subcategory ?? "—"}
                                {classification.isNewSubcategory && <NewBadge />}
                            </span>
                        }
                        stepId="category"
                    />

                    {installment.category && (
                        <WizardReviewRow
                            icon={<Layers className="size-4" />}
                            label="Vigência do ajuste"
                            value={isAll ? `Todo o parcelamento (${affected}x)` : `Apenas parcelas em aberto (${affected}x)`}
                            stepId="scope"
                        />
                    )}
                </WizardReviewCard>

                <WizardReviewHint>
                    A identificação visual do parcelamento (ícone e cor) será atualizada automaticamente para a nova categoria.
                </WizardReviewHint>
            </div>
        );
    };

    return [
        ...classificationMobileSteps<ChangeInstallmentCategoryValues>(options, translateIconSearchAction),
        {
            id: "scope",
            title: "Vigência do ajuste",
            when: () => installment.category !== null,
            schema: ScopeStepSchema,
            fields: [
                {
                    name: "scope",
                    children: (_ctx, field) => (
                        <ScopeControl
                            variant="drawer"
                            value={(field.value as InstallmentCategoryScope) ?? (openCount > 0 ? "OPEN_ONLY" : "ALL")}
                            onChange={field.onChange}
                            openCount={openCount}
                            totalInstallments={installment.totalInstallments}
                        />
                    ),
                },
            ],
        },
        { id: "review", title: "Resumo", submitText: categoryTexts(installment).submit, component: ReviewContent },
    ];
}
