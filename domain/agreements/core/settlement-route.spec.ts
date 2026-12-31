import { describe, expect, it } from "vitest";
import type { SettlementLink } from "../models/agreement-account.schema";
import { resolveSettlementRoute } from "./settlement-route";

const OWN = 1;
const link = (
    balanceId: number,
    other: SettlementLink["other"],
    extra: Partial<SettlementLink> = {},
): SettlementLink => ({ balanceId, direction: "OUT", mode: "AUTO", other, ...extra });
const route = (links: SettlementLink[]) => resolveSettlementRoute(10, OWN, links);

describe("resolveSettlementRoute", () => {
    it("sem vínculo, ou com carteira do mesmo espaço, é a carteira, com a sugerida quando há", () => {
        expect(route([])).toEqual({ kind: "WALLET", walletId: null });
        expect(route([link(10, { balanceId: 20, contextId: OWN, type: "WALLET" })])).toEqual({ kind: "WALLET", walletId: 20 });
        expect(route([link(99, { balanceId: 20, contextId: OWN, type: "CREDIT" })])).toEqual({ kind: "WALLET", walletId: null });
    });

    it("cartão do mesmo espaço encerra o caminho", () => {
        expect(route([link(10, { balanceId: 20, contextId: OWN, type: "CREDIT" })])).toEqual({ kind: "CARD", cardId: 20 });
    });

    it.each(["RECEIVABLE", "CREDIT", "WALLET"] as const)("conta %s de outro espaço é da outra pessoa", (type) => {
        expect(route([link(10, { balanceId: 20, contextId: 2, type }, { mode: "MANUAL" })])).toEqual({
            kind: "OTHER_SPACE",
            contextId: 2,
            mode: "MANUAL",
        });
    });

    it("quem recebe enxerga o espaço de quem baixa na conta", () => {
        const incoming = link(10, { balanceId: 20, contextId: 2, type: "PAYABLE" }, { direction: "IN" });
        expect(route([incoming])).toEqual({ kind: "OTHER_SPACE", contextId: 2, mode: "AUTO" });
    });

    it("vínculo que chega do mesmo espaço não muda por onde a conta baixa", () => {
        const incoming = link(10, { balanceId: 20, contextId: OWN, type: "PAYABLE" }, { direction: "IN" });
        expect(route([incoming])).toEqual({ kind: "WALLET", walletId: null });
    });

    it("repasse: segue a conta do mesmo espaço até o fim, sem entrar em laço", () => {
        const first = link(10, { balanceId: 11, contextId: OWN, type: "PAYABLE" });
        expect(route([first, link(11, { balanceId: 20, contextId: 3, type: "RECEIVABLE" }, { mode: "MANUAL" })])).toEqual({
            kind: "OTHER_SPACE",
            contextId: 3,
            mode: "MANUAL",
        });
        expect(route([first, link(11, { balanceId: 10, contextId: OWN, type: "PAYABLE" })])).toEqual({ kind: "WALLET", walletId: null });
    });
});
