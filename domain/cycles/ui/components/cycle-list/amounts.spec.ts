import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleAmounts } from "./amounts";
import { CycleListRow } from "./item";
import { CyclePaymentSummary } from "./payment-summary";

const partial: CycleListItem = {
    from: "2027-01-01",
    to: "2027-01-31",
    dueDate: "2027-01-20",
    title: "Parcela 3 de 3",
    subtitle: null,
    agreement: null,
    direction: "DEBIT",
    status: "PARTIAL",
    amount: 40000,
    paid: 15000,
    transferred: null,
    remaining: 25000,
    links: [],
};
const untouched: CycleListItem = { ...partial, status: "PENDING", paid: 0, remaining: 40000 };

const textOf = <P extends object>(component: ComponentType<P>, props: P) =>
    renderToStaticMarkup(createElement(component, props))
        .replace(/<[^>]+>/g, "|")
        .replace(/\u00a0/g, " ")
        .replace(/\|+/g, "|");

describe("ciclo pago em parte", () => {
    it("tabela: o que falta em destaque, o total e o pago como apoio", () => {
        expect(textOf(CycleAmounts, { item: partial })).toMatch(/^\|R\$ 250,00\|de R\$ 400,00\|Pago: R\$ 150,00\|$/);
        expect(textOf(CycleAmounts, { item: untouched })).toMatch(/^\|R\$ 400,00\|Pago: R\$ 0,00\|$/);
    });

    it("linha do celular: um valor só, e o total apenas para leitor de tela", () => {
        const html = renderToStaticMarkup(createElement(CycleListRow, { item: partial }));
        expect(html).toMatch(/class="sr-only">em aberto, de R\$\s400,00</);
        expect(textOf(CycleListRow, { item: partial })).toMatch(/R\$ 250,00\|em aberto.*Parcial/);
        expect(textOf(CycleListRow, { item: untouched })).not.toContain("em aberto");
    });

    it("resumo: complementa o topo sem repetir o que falta", () => {
        expect(textOf(CyclePaymentSummary, { item: partial, paid: 15000 })).toMatch(/Pago.*Total.*150,00.*400,00/);
        expect(textOf(CyclePaymentSummary, { item: partial, paid: 15000 })).not.toContain("250,00");
        expect(textOf(CyclePaymentSummary, { item: untouched, paid: 0 })).toContain("Em aberto");
    });
});

describe("ciclo sem valor definido", () => {
    const undefinedAmount: CycleListItem = { ...untouched, amount: null, remaining: 0 };

    it("mostra o texto no lugar do número, sem pago nem resumo", () => {
        expect(textOf(CycleAmounts, { item: undefinedAmount })).toBe("|Sem valor|");
        expect(textOf(CycleListRow, { item: undefinedAmount })).not.toContain("R$");
        expect(textOf(CyclePaymentSummary, { item: undefinedAmount, paid: 0 })).toBe("");
    });
});
