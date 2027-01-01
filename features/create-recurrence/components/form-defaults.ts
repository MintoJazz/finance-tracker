import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import { toDateString } from "@/lib/civil-date";

export function getCreateRecurrenceDefaults(
    overrides?: Partial<CreateRecurrenceFormValues>,
): CreateRecurrenceFormValues {
    const month = new Date().getMonth() + 1;
    return {
        direction: "DEBIT",
        name: "",
        hasAmount: false,
        amount: 0,
        frequency: "MONTHLY",
        startDate: toDateString(new Date()) as string,
        hasCustomClosingDate: false,
        dueDay: 10,
        closingDay: 5,
        dueMonth: month,
        closingMonth: month,
        hasPaymentMethod: false,
        paymentMethod: null,
        hasCategory: false,
        categoryId: null,
        newCategory: null,
        subcategoryId: null,
        newSubcategory: null,
        ...overrides,
    };
}
