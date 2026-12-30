import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { AccountLink, AccountType } from "@/types/account-link.types";
import { isLinkCard, resolveLinkHref } from "./account-link";
import { resolveLinksMeta } from "./statement-item";

const link = (type: AccountType, label = "Relação", period: AccountLink["period"] = null): AccountLink => ({
    type,
    label,
    target: { id: 7, name: "Nubank", icon: null, color: null },
    period,
});

describe("resolveLinkHref", () => {
    it("cartão abre na fatura certa, ou na atual quando não se sabe qual é", () => {
        const period = { from: "2026-11-04", to: "2026-12-03" };
        assert.equal(resolveLinkHref(link("CREDIT", "Fatura", period)), "/cards/7?from=2026-11-04&to=2026-12-03");
        assert.equal(resolveLinkHref(link("CREDIT")), "/cards/7");
    });

    it("conta sem página não leva a lugar nenhum", () => {
        assert.equal(resolveLinkHref(link("RESERVE")), null);
        assert.equal(resolveLinkHref(link("CATEGORY")), null);
    });

    it("a recorrência abre o perfil; o pontual não tem página e fica como texto", () => {
        assert.equal(resolveLinkHref(link("PAYABLE")), "/recurrences/7");
        assert.equal(resolveLinkHref({ ...link("PAYABLE"), isOneTime: true }), null);
        assert.equal(isLinkCard({ ...link("RECEIVABLE"), isOneTime: true }), false);
    });

    it("parcelamento abre o perfil", () => {
        assert.equal(resolveLinkHref(link("INSTALLMENT")), "/installments/7");
    });
});

describe("isLinkCard", () => {
    it("categoria é cartão mesmo sem página; a reserva fica nos detalhes", () => {
        assert.equal(isLinkCard(link("CATEGORY")), true);
        assert.equal(isLinkCard(link("WALLET")), true);
        assert.equal(isLinkCard(link("RESERVE")), false);
    });
});

describe("resolveLinksMeta", () => {
    const base = { kind: "EXPENSE", effect: "decrease" } as const;

    it("categoria só pelo nome, com quantas mais há", () => {
        assert.equal(resolveLinksMeta({ ...base, links: [link("CATEGORY")] }), "Nubank");
        assert.equal(resolveLinksMeta({ ...base, links: [link("CATEGORY"), link("CATEGORY")] }), "Nubank +1");
    });

    it("transferência vira seta; fatura leva a relação", () => {
        assert.equal(resolveLinksMeta({ kind: "TRANSFER", effect: "decrease", links: [link("WALLET")] }), "→ Nubank");
        assert.equal(resolveLinksMeta({ kind: "TRANSFER", effect: "increase", links: [link("WALLET")] }), "← Nubank");
        assert.equal(resolveLinksMeta({ ...base, links: [link("CREDIT", "Fatura")] }), "Fatura Nubank");
    });

    it("sem vínculos, a linha não tem meta", () => {
        assert.equal(resolveLinksMeta({ ...base, links: [] }), null);
    });
});
