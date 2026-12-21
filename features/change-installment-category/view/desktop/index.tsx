"use client";

import { CategoryWizardDesktop } from "@/features/change-installment-category/blocks/category-wizard/desktop";
import type { ChangeInstallmentCategoryModalProps } from "@/features/change-installment-category/view/types";

export default function ChangeInstallmentCategoryModalViewDesktop(props: ChangeInstallmentCategoryModalProps) {
    return <CategoryWizardDesktop {...props} />;
}
