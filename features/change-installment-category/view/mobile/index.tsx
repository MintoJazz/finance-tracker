"use client";

import { CategoryWizardMobile } from "@/features/change-installment-category/blocks/category-wizard/mobile";
import type { ChangeInstallmentCategoryModalProps } from "@/features/change-installment-category/view/types";

export default function ChangeInstallmentCategoryModalViewMobile(props: ChangeInstallmentCategoryModalProps) {
    return <CategoryWizardMobile {...props} />;
}
