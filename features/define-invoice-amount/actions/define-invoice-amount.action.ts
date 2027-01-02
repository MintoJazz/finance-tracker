"use server";

import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { defineInvoiceAmount } from "../factory";
import { DefineInvoiceAmountSchema, type DefineInvoiceAmountInput } from "../schemas/define-invoice-amount.schema";
import { revalidateInvoice } from "./revalidate-invoice";

export async function defineInvoiceAmountAction(input: DefineInvoiceAmountInput): Promise<Result<void>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = DefineInvoiceAmountSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    const result = await defineInvoiceAmount(session, parsed.data);
    if (result.success) revalidateInvoice();

    return result;
}
