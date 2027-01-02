import { revalidatePath } from "next/cache";

/** As telas que mostram a fatura, o limite do cartão ou a situação das parcelas que estão nela. */
export function revalidateInvoice() {
    revalidatePath("/planner");
    revalidatePath("/operations");
    revalidatePath("/cards");
    revalidatePath("/cards/[id]", "page");
    revalidatePath("/recurrences");
    revalidatePath("/recurrences/[id]", "page");
    revalidatePath("/installments");
    revalidatePath("/installments/[id]", "page");
}
