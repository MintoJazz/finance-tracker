import { describe, expect, it } from "vitest";
import { toWalletDetails, toWalletSummary, type WalletRow } from "./wallet.mapper";

const row: WalletRow = {
    id: 7,
    name: "Nubank",
    createdAt: new Date("2025-01-10T10:00:00Z"),
    removedAt: null,
    appearance: null,
    movements: [],
};

describe("mapper de carteira", () => {
    it("a última atividade é o dia civil do servidor, o mesmo do extrato", () => {
        const dueDate = new Date(2026, 2, 10, 23, 30);
        expect(toWalletSummary({ ...row, movements: [{ entry: { dueDate } }] }, 0).lastActivityAt).toBe("2026-03-10");
    });

    it("sem movimento, não há última atividade", () => {
        expect(toWalletSummary(row, 0).lastActivityAt).toBeNull();
    });

    it("isArchived vem de removedAt", () => {
        expect(toWalletSummary(row, 0).isArchived).toBe(false);
        expect(toWalletSummary({ ...row, removedAt: new Date() }, 0).isArchived).toBe(true);
    });

    it("sem aparência cadastrada, ícone e cor são nulos", () => {
        expect(toWalletSummary(row, 0)).toMatchObject({ icon: null, color: null });
    });

    it("o saldo vem com sinal e o detalhe acrescenta createdAt", () => {
        expect(toWalletDetails(row, -4500)).toEqual({ ...toWalletSummary(row, -4500), createdAt: row.createdAt });
    });
});
