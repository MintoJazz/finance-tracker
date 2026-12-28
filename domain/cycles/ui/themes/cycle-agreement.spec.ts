import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { CycleAgreementType, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { resolveAgreementHref } from "./cycle-agreement";

const cycle = (type: CycleAgreementType | null): CycleListItem => ({
    from: "2026-12-01", to: "2026-12-31", dueDate: "2026-12-31", title: "Ciclo", subtitle: null,
    agreement: type && { type, target: { id: 7, name: "Acordo", icon: null, color: null } },
    direction: "DEBIT", status: "PENDING", amount: 100, paid: 0, transferred: null, remaining: 100, links: [],
});

describe("resolveAgreementHref", () => {
    it("abre a página do acordo, e a fatura no período do ciclo", () => {
        assert.equal(resolveAgreementHref(cycle("RECURRENCE")), "/recurrences/7");
        assert.equal(resolveAgreementHref(cycle("INSTALLMENT")), "/installments/7");
        assert.equal(resolveAgreementHref(cycle("CARD_INVOICE")), "/cards/7?from=2026-12-01&to=2026-12-31");
    });

    it("não há página no pontual nem no ciclo sem acordo", () => {
        assert.equal(resolveAgreementHref(cycle("ONE_TIME")), null);
        assert.equal(resolveAgreementHref(cycle(null)), null);
    });
});
