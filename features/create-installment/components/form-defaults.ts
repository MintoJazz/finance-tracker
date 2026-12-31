import { fromDateString, toDateString } from "@/lib/civil-date";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";

export { fromDateString, toDateString };

export function getInstallmentFormDefaults(overrides?: Partial<InstallmentFormValues>): InstallmentFormValues {
    return {
        name: "",
        totalAmount: 0,
        totalInstallments: 12,
        purchaseDate: toDateString(new Date()) as string,
        paymentMethod: null,
        categoryId: null,
        newCategory: null,
        subcategoryId: null,
        newSubcategory: null,
        ...overrides,
    };
}
