import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MovementStatementFetcher } from "../fetchers/movement-statement.fetcher";
import { searchableTypes, toTypeConditions } from "../fetchers/statement-search";
import {
    WALLET_STATEMENT_SEARCH,
    WalletStatementPrismaQueries,
} from "./wallet-statement-prisma.queries";
import { CARD_STATEMENT_SEARCH, CardStatementPrismaQueries } from "./card-statement-prisma.queries";
import type { CyclePeriodPrismaFetcher } from "@/modules/cycles/infra/repositories/cycle-period-prisma.fetcher";

const NO_PERIODS = {} as CyclePeriodPrismaFetcher;

const BALANCE_ID = 10;
const UNUSED_FETCHER = {} as MovementStatementFetcher;

describe("Busca do extrato da carteira", () => {
    const filters = WALLET_STATEMENT_SEARCH.typeFilters;

    it("filtra o período pela data de caixa", () => {
        assert.equal(WALLET_STATEMENT_SEARCH.dateBasis, "cash");
    });

    it("INCOME: entrada de lançamento direto, provisão ou abertura de cobrança", () => {
        assert.deepEqual(filters.INCOME?.(BALANCE_ID), {
            direction: "CREDIT",
            entry: { type: { in: ["DIRECT", "ACCRUAL", "CLAIM_OPENING"] } },
        });
    });

    it("EXPENSE: saída contra categoria, excluindo a própria conta", () => {
        assert.deepEqual(filters.EXPENSE?.(BALANCE_ID), {
            direction: "DEBIT",
            entry: {
                type: { in: ["DIRECT", "ACCRUAL"] },
                movements: {
                    some: {
                        balanceId: { not: BALANCE_ID },
                        balance: { balanceType: "CATEGORY" },
                    },
                },
            },
        });
    });

    it("SETTLEMENT e RECEIPT: a mesma quitação, separada pelo sinal do valor", () => {
        const entry = {
            type: { in: ["SETTLEMENT", "CLAIM_PAYMENT", "CLAIM_RECEIPT"] },
            movements: {
                some: {
                    balanceId: { not: BALANCE_ID },
                    balance: { balanceType: { in: ["CREDIT", "PAYABLE", "RECEIVABLE"] } },
                },
            },
        };
        assert.deepEqual(filters.SETTLEMENT?.(BALANCE_ID), { amount: { lt: 0 }, entry });
        assert.deepEqual(filters.RECEIPT?.(BALANCE_ID), { amount: { gte: 0 }, entry });
    });

    it("TRANSFER: transferência para outra conta de custódia", () => {
        assert.deepEqual(filters.TRANSFER?.(BALANCE_ID), {
            entry: {
                type: "TRANSFER",
                movements: {
                    some: {
                        balanceId: { not: BALANCE_ID },
                        balance: { balanceType: { in: ["WALLET", "RESERVE"] } },
                    },
                },
            },
        });
    });

    it("opções de tipo: os tipos filtráveis, no vocabulário da carteira", () => {
        const options = new WalletStatementPrismaQueries(UNUSED_FETCHER, NO_PERIODS).typeOptions();
        assert.deepEqual(
            options.map((o) => o.value),
            ["INCOME", "EXPENSE", "TRANSFER", "SETTLEMENT", "RECEIPT", "ADJUSTMENT", "REVERSAL"]
        );
        assert.equal(options.find((o) => o.value === "SETTLEMENT")?.label, "Pagamento");
        assert.equal(options.find((o) => o.value === "RECEIPT")?.label, "Recebimento");
    });
});

describe("Busca do extrato do cartão", () => {
    const filters = CARD_STATEMENT_SEARCH.typeFilters;

    it("filtra o período pela competência", () => {
        assert.equal(CARD_STATEMENT_SEARCH.dateBasis, "competence");
    });

    it("PURCHASE: débito contra categoria", () => {
        assert.deepEqual(filters.PURCHASE?.(BALANCE_ID), {
            direction: "DEBIT",
            entry: {
                type: { in: ["DIRECT", "ACCRUAL"] },
                movements: {
                    some: {
                        balanceId: { not: BALANCE_ID },
                        balance: { balanceType: "CATEGORY" },
                    },
                },
            },
        });
    });

    it("SETTLEMENT: crédito pago com carteira ou reserva", () => {
        assert.deepEqual(filters.SETTLEMENT?.(BALANCE_ID), {
            direction: "CREDIT",
            entry: {
                type: "SETTLEMENT",
                movements: {
                    some: {
                        balanceId: { not: BALANCE_ID },
                        balance: { balanceType: { in: ["WALLET", "RESERVE"] } },
                    },
                },
            },
        });
    });

    it("TRANSFER: dívida vinda de obrigação ou parcelamento", () => {
        assert.deepEqual(filters.TRANSFER?.(BALANCE_ID), {
            entry: {
                type: "TRANSFER",
                movements: {
                    some: {
                        balanceId: { not: BALANCE_ID },
                        balance: {
                            balanceType: { in: ["PAYABLE", "RECEIVABLE", "INSTALLMENT"] },
                        },
                    },
                },
            },
        });
    });

    it("opções de tipo: os tipos filtráveis, no vocabulário do cartão", () => {
        const options = new CardStatementPrismaQueries(UNUSED_FETCHER, NO_PERIODS).typeOptions();
        assert.deepEqual(
            options.map((o) => o.value),
            ["PURCHASE", "SETTLEMENT", "TRANSFER", "ADJUSTMENT", "REVERSAL"]
        );
        assert.equal(
            options.find((o) => o.value === "SETTLEMENT")?.label,
            "Pagamento de fatura"
        );
    });
});

describe("toTypeConditions", () => {
    it("monta uma condição por tipo pedido, na ordem pedida", () => {
        const conds = toTypeConditions(CARD_STATEMENT_SEARCH, BALANCE_ID, ["PURCHASE", "SETTLEMENT"]);
        assert.equal(conds.length, 2);
        assert.equal(conds[0].direction, "DEBIT");
        assert.equal(conds[1].direction, "CREDIT");
    });

    it("ignora tipos que o contexto não declara", () => {
        assert.deepEqual(toTypeConditions(CARD_STATEMENT_SEARCH, BALANCE_ID, ["INCOME"]), []);
    });

    it("searchableTypes devolve as chaves declaradas", () => {
        assert.deepEqual(searchableTypes(CARD_STATEMENT_SEARCH), [
            "PURCHASE",
            "SETTLEMENT",
            "TRANSFER",
            "ADJUSTMENT",
            "REVERSAL",
        ]);
    });
});
