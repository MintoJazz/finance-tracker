import { DomainError } from "@/lib/domain-error";
import type { CardEntity } from "@/domain/cards/models/card.schema";

export class CardDomainError extends DomainError {
    constructor(
        message: string,
        public readonly code: string,
    ) {
        super(message);
    }
}

export type CardEntryBlocker = "NOT_FOUND" | "ARCHIVED";

/**
 * O que impede o cartão de receber uma compra: não existe no espaço ou está arquivado
 * (`DIR-DB-011`). Quem usa decide a mensagem; o tipo do saldo é conferido pela busca do cartão.
 */
export function cardEntryBlocker(card: Pick<CardEntity, "isArchived"> | null): CardEntryBlocker | null {
    if (!card) return "NOT_FOUND";
    return card.isArchived ? "ARCHIVED" : null;
}

/** O cartão aceita compra quando existe e está ativo. Devolve o próprio cartão. */
export function assertCardAcceptsEntry(card: CardEntity | null): CardEntity {
    const blocker = cardEntryBlocker(card);
    if (blocker === "NOT_FOUND" || !card) throw new CardDomainError("Cartão não encontrado.", "CARD_NOT_FOUND");
    if (blocker === "ARCHIVED") throw new CardDomainError("O cartão selecionado está arquivado.", "CARD_ARCHIVED");
    return card;
}
