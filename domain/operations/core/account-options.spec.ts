import { describe, expect, it } from "vitest";
import { pinAccount, toAccountOptions } from "./account-options";

const wallet = (id: number, name: string, amount: number) => ({ id, name, icon: null, color: null, amount, lastActivityAt: null, isArchived: false });
const card = (id: number, name: string, availableLimit: number) =>
    ({ id, name, icon: null, color: null, limit: 0, usedLimit: 0, availableLimit, closingDay: 1, dueDay: 2, lastActivityAt: null, isArchived: false });

describe("toAccountOptions", () => {
    it("junta carteiras e cartões por nome, com saldo e limite disponível", () => {
        expect(toAccountOptions([wallet(1, "Zeta", 500)], [card(2, "Alfa", 9000)])).toEqual([
            { id: 2, name: "Alfa", icon: null, color: null, kind: "CREDIT", subtitle: "Cartão de crédito", balance: 9000 },
            { id: 1, name: "Zeta", icon: null, color: null, kind: "WALLET", subtitle: "Carteira", balance: 500 },
        ]);
    });

    it("o saldo da carteira pode ser negativo", () => {
        expect(toAccountOptions([wallet(1, "A", -100)], [])[0].balance).toBe(-100);
    });

    it("sem contas, lista vazia", () => {
        expect(toAccountOptions([], [])).toEqual([]);
    });
});

describe("pinAccount", () => {
    const accounts = toAccountOptions([wallet(1, "A", 0), wallet(2, "B", 0), wallet(3, "C", 0)], []);
    const idsOf = (id: number | null) => pinAccount(accounts, id).map((account) => account.id);

    it("a marcada vem primeiro e as outras mantêm a ordem; sem marcada, nada muda", () => {
        expect(idsOf(3)).toEqual([3, 1, 2]);
        expect(idsOf(null)).toEqual([1, 2, 3]);
        expect(idsOf(99)).toEqual([1, 2, 3]);
    });
});
