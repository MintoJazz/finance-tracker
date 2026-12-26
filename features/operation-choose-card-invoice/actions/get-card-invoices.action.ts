"use server";

import { getSession } from "@/lib/server/session";
import { failure, type Result } from "@/types/result.types";
import { getCardInvoices } from "../factory";
import { CardInvoicesInputSchema, type CardInvoices } from "../schemas/card-invoices.schema";

/** As faturas de um cartão num ano, para o passo da fatura. */
export async function getCardInvoicesAction(input: unknown): Promise<Result<CardInvoices>> {
    const session = await getSession();
    if (!session) return failure("Não autenticado");

    const parsed = CardInvoicesInputSchema.safeParse(input);
    if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dados inválidos");

    return getCardInvoices(session, parsed.data);
}
