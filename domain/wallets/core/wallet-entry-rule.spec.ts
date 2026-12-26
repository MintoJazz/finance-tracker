import { describe, expect, it } from "vitest";
import { assertWalletAcceptsEntry, WalletDomainError } from "./wallet-entry-rule";

const wallet = { id: 1, name: "Principal", contextId: 1, isArchived: false };

describe("assertWalletAcceptsEntry", () => {
    it("aceita a carteira ativa", () => {
        expect(assertWalletAcceptsEntry(wallet)).toBe(wallet);
    });

    it("recusa a que não existe", () => {
        expect(() => assertWalletAcceptsEntry(null)).toThrow(WalletDomainError);
    });

    it("recusa a arquivada", () => {
        expect(() => assertWalletAcceptsEntry({ ...wallet, isArchived: true })).toThrow("arquivada");
    });
});
