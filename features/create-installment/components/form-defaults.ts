import { fromDateString, toDateString } from "@/lib/civil-date";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";

export { fromDateString, toDateString };

export function getInstallmentFormDefaults(overrides?: Partial<InstallmentFormValues>): InstallmentFormValues {
    return {
        name: "",
        amountMode: "TOTAL_AMOUNT",
        totalAmount: 0,
        installmentAmount: 0,
        totalInstallments: 12,
        purchaseDate: toDateString(new Date()) as string,
        paymentMethod: null,
        firstInvoice: null,
        categoryId: null,
        newCategory: null,
        subcategoryId: null,
        newSubcategory: null,
        ...overrides,
    };
}
