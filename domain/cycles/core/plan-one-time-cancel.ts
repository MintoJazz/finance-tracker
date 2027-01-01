import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";

/**
 * O que estornar para cancelar um pontual: tudo o que ele lançou. Com pagamento, mesmo em parte, não se
 * cancela: o dinheiro já saiu, e desfazer o pagamento é uma decisão à parte.
 */
export function planOneTimeCancel(entries: LiveEntry[]): LiveEntry[] {
    if (entries.some(({ type }) => type === "SETTLEMENT" || type === "TRANSFER")) {
        throw new DomainError("Este lançamento já tem pagamento. Desfaça primeiro o pagamento e depois cancele.");
    }
    return entries;
}
