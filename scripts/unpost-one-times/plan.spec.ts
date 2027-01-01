import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { planUnpost } from "./plan";

const CONTRACT = { amount: 85000, dueDate: "2027-01-15" };
const live = (id: number, type: LiveEntry["type"], amount: number, competenceDate = CONTRACT.dueDate): LiveEntry => ({ id, type, competenceDate, movements: [{ balanceId: 60, amount }, { balanceId: 9, amount: -amount }] });
const plan = (entries: LiveEntry[], isEnabled = true) => planUnpost(60, isEnabled, entries, CONTRACT);

describe("planUnpost", () => {
    it("só a conta, igual ao contrato: estorna, a pagar ou a receber", () => {
        for (const amount of [-85000, 85000]) assert.deepEqual(plan([live(1, "ACCRUAL", amount)]), { kind: "REVERSE", entryId: 1, posted: CONTRACT });
    });

    it("valor ou data diferentes do contrato: não mexe, só avisa", () => {
        assert.equal(plan([live(1, "ACCRUAL", -90000)]).kind, "DIVERGES");
        assert.equal(plan([live(1, "ACCRUAL", -85000, "2027-01-16")]).kind, "DIVERGES");
    });

    it("sem lançamento, com pagamento, de cobrança ou desativado: não mexe", () => {
        assert.equal(plan([]).kind, "ALREADY_OPEN");
        assert.equal(plan([live(1, "ACCRUAL", -85000), live(2, "SETTLEMENT", 5000)]).kind, "HAS_PAYMENT");
        assert.equal(plan([live(1, "CLAIM_OPENING", -85000)]).kind, "HAS_PAYMENT");
        assert.equal(plan([live(1, "ACCRUAL", -85000)], false).kind, "DISABLED");
    });
});
