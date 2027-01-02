"use server";

import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { clearInvoiceAmount } from "../factory";
import { InvoiceRefSchema, type InvoiceRef } from "../schemas/define-invoice-amount.schema";
import { revalidateInvoice } from "./revalidate-invoice";

export async function clearInvoiceAmountAction(input: InvoiceRef): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = InvoiceRefSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await clearInvoiceAmount(session, parsed.data);
    if (result.success) revalidateInvoice();

    return result;
}
