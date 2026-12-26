import { describe, expect, it } from "vitest";
import { assertCardAcceptsEntry, CardDomainError, cardEntryBlocker } from "./card-entry-rule";

const card = { id: 1, name: "Nubank", contextId: 1, isArchived: false };

describe("cardEntryBlocker", () => {
    it("não há bloqueio para o cartão ativo", () => expect(cardEntryBlocker(card)).toBeNull());
    it("cartão inexistente", () => expect(cardEntryBlocker(null)).toBe("NOT_FOUND"));
    it("cartão arquivado", () => expect(cardEntryBlocker({ isArchived: true })).toBe("ARCHIVED"));
});

describe("assertCardAcceptsEntry", () => {
    it("aceita o cartão ativo", () => expect(assertCardAcceptsEntry(card)).toBe(card));
    it("recusa o inexistente", () => expect(() => assertCardAcceptsEntry(null)).toThrow(CardDomainError));
    it("recusa o arquivado", () => expect(() => assertCardAcceptsEntry({ ...card, isArchived: true })).toThrow("arquivado"));
});
