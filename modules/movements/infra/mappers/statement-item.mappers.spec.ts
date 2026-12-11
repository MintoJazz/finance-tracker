import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type {
    BalanceType as PrismaBalanceType,
    EntryType as PrismaEntryType,
} from "@/prisma/generated/prisma/client";
import type { MovementStatementRow } from "../fetchers/movement-statement.fetcher";
import { CARD_ENTRY_TYPES, CardStatementItemMapper } from "./card-statement-item.mapper";
import { resolveKind } from "./statement-item.helpers";
import { WALLET_ENTRY_TYPES, WalletStatementItemMapper } from "./wallet-statement-item.mapper";

const OWN_BALANCE_ID = 1;

/** Linha mínima: a perna da conta exibida (`amount`) e uma contraparte (`counterpart`). */
function makeRow(opts: {
    amount: number;
    entryType: PrismaEntryType;
    counterpart?: {
        id?: number;
        balanceType: PrismaBalanceType;
        appearance?: { icon: string | null; color: string | null } | null;
    } | null;
    reversed?: boolean;
}): MovementStatementRow {
    const direction = opts.amount >= 0 ? "CREDIT" : "DEBIT";
    const own = {
        id: 100,
        balanceId: OWN_BALANCE_ID,
        direction,
        amount: opts.amount,
        balance: { id: OWN_BALANCE_ID, name: "Conta", balanceType: "WALLET", appearance: null },
    } as const;
    const other = opts.counterpart
        ? [
              {
                  id: 101,
                  balanceId: opts.counterpart.id ?? 2,
                  direction: direction === "CREDIT" ? "DEBIT" : "CREDIT",
                  amount: -opts.amount,
                  balance: {
                      id: opts.counterpart.id ?? 2,
                      name: "Contraparte",
                      balanceType: opts.counterpart.balanceType,
                      appearance: opts.counterpart.appearance ?? null,
                  },
              } as const,
          ]
        : [];

    return {
        id: 100,
        balanceId: OWN_BALANCE_ID,
        amount: opts.amount,
        direction,
        entry: {
            id: 50,
            description: "Lançamento",
            dueDate: new Date(2026, 11, 5, 12),
            competanceDate: null,
            type: opts.entryType,
            reversedBy: opts.reversed ? { id: 51 } : null,
            movements: opts.counterpart === null ? [] : [own, ...other],
        },
    } as unknown as MovementStatementRow;
}

describe("Projeção comum (data, valor, contraparte)", () => {
    it("projeta data civil, valor absoluto, título e estorno", () => {
        const item = WalletStatementItemMapper.toListItem(
            makeRow({
                amount: -1500,
                entryType: "DIRECT",
                counterpart: { balanceType: "CATEGORY" },
                reversed: true,
            })
        );
        assert.equal(item.date, "2026-12-05");
        assert.equal(item.amount, 1500);
        assert.equal(item.title, "Lançamento");
        assert.equal(item.entryId, 50);
        assert.equal(item.isReversed, true);
    });

    it("usa a primeira perna de outra conta como contraparte, com aparência", () => {
        const appearance = { icon: "food", color: "orange" };
        const item = WalletStatementItemMapper.toListItem(
            makeRow({
                amount: -1500,
                entryType: "DIRECT",
                counterpart: { id: 9, balanceType: "CATEGORY", appearance },
            })
        );
        assert.equal(item.counterpart.account, "CATEGORY");
        assert.equal(item.counterpart.id, 9);
        assert.equal(item.counterpart.name, "Contraparte");
        assert.deepEqual(item.counterpart.appearance, appearance);
    });

    it("sem pernas, devolve contraparte vazia e não navegável", () => {
        const item = WalletStatementItemMapper.toListItem(
            makeRow({ amount: 100, entryType: "ADJUSTMENT", counterpart: null })
        );
        assert.deepEqual(item.counterpart, {
            account: null,
            id: null,
            name: null,
            appearance: null,
            relation: null,
            navigable: false,
        });
    });
});

describe("WalletStatementItemMapper", () => {
    it("débito direto é despesa, diminui o saldo e não é favorável", () => {
        const item = WalletStatementItemMapper.toListItem(
            makeRow({ amount: -1000, entryType: "DIRECT", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "EXPENSE");
        assert.equal(item.typeLabel, "Despesa");
        assert.equal(item.effect, "decrease");
        assert.equal(item.favorable, false);
        assert.equal(item.counterpart.relation, null);
        assert.equal(item.counterpart.navigable, false);
    });

    it("crédito direto é receita, aumenta o saldo e é favorável", () => {
        const item = WalletStatementItemMapper.toListItem(
            makeRow({ amount: 1000, entryType: "DIRECT", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "INCOME");
        assert.equal(item.effect, "increase");
        assert.equal(item.favorable, true);
    });

    it("estorno a crédito aumenta o saldo mas não é favorável", () => {
        const item = WalletStatementItemMapper.toListItem(
            makeRow({ amount: 1000, entryType: "REVERSAL", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "REVERSAL");
        assert.equal(item.effect, "increase");
        assert.equal(item.favorable, false);
    });

    it("quitação se chama Pagamento", () => {
        const item = WalletStatementItemMapper.toListItem(
            makeRow({ amount: -1000, entryType: "SETTLEMENT", counterpart: { balanceType: "CREDIT" } })
        );
        assert.equal(item.kind, "SETTLEMENT");
        assert.equal(item.typeLabel, "Pagamento");
        assert.equal(item.counterpart.relation, "invoice");
        assert.equal(item.counterpart.navigable, true);
    });

    it("transferência: custódia é destino no débito e origem no crédito, sem link", () => {
        const out = WalletStatementItemMapper.toListItem(
            makeRow({ amount: -1000, entryType: "TRANSFER", counterpart: { balanceType: "WALLET" } })
        );
        const inn = WalletStatementItemMapper.toListItem(
            makeRow({ amount: 1000, entryType: "TRANSFER", counterpart: { balanceType: "RESERVE" } })
        );
        assert.equal(out.counterpart.relation, "to");
        assert.equal(inn.counterpart.relation, "from");
        assert.equal(out.counterpart.navigable, false);
        assert.equal(inn.counterpart.navigable, false);
    });

    it("contratos são relação contrato e navegáveis", () => {
        for (const balanceType of ["PAYABLE", "RECEIVABLE", "INSTALLMENT"] as const) {
            const item = WalletStatementItemMapper.toListItem(
                makeRow({ amount: -1000, entryType: "CLAIM_PAYMENT", counterpart: { balanceType } })
            );
            assert.equal(item.counterpart.relation, "contract", balanceType);
            assert.equal(item.counterpart.navigable, true, balanceType);
        }
    });
});

describe("CardStatementItemMapper", () => {
    it("débito direto é compra, aumenta a dívida e não é favorável", () => {
        const item = CardStatementItemMapper.toListItem(
            makeRow({ amount: -1000, entryType: "DIRECT", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "PURCHASE");
        assert.equal(item.typeLabel, "Compra");
        assert.equal(item.effect, "increase");
        assert.equal(item.favorable, false);
        assert.equal(item.counterpart.navigable, false);
    });

    it("pagamento de fatura reduz a dívida, é favorável e aponta quem pagou", () => {
        const item = CardStatementItemMapper.toListItem(
            makeRow({ amount: 1000, entryType: "SETTLEMENT", counterpart: { balanceType: "WALLET" } })
        );
        assert.equal(item.kind, "SETTLEMENT");
        assert.equal(item.typeLabel, "Pagamento de fatura");
        assert.equal(item.effect, "decrease");
        assert.equal(item.favorable, true);
        assert.equal(item.counterpart.relation, "paid-with");
        assert.equal(item.counterpart.navigable, true);
    });

    it("estorno é favorável mesmo a débito", () => {
        const item = CardStatementItemMapper.toListItem(
            makeRow({ amount: -1000, entryType: "REVERSAL", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "REVERSAL");
        assert.equal(item.favorable, true);
    });

    it("outro cartão é relação fatura; contrato é relação contrato; ambos navegáveis", () => {
        const card = CardStatementItemMapper.toListItem(
            makeRow({ amount: 1000, entryType: "TRANSFER", counterpart: { balanceType: "CREDIT" } })
        );
        const contract = CardStatementItemMapper.toListItem(
            makeRow({ amount: -1000, entryType: "CLAIM_OPENING", counterpart: { balanceType: "INSTALLMENT" } })
        );
        assert.equal(card.counterpart.relation, "invoice");
        assert.equal(contract.counterpart.relation, "contract");
        assert.equal(card.counterpart.navigable, true);
        assert.equal(contract.counterpart.navigable, true);
    });
});

describe("Natureza do lançamento por conta (tabela de tipos de cada contexto)", () => {
    it("carteira: lançamento direto, provisão e abertura de cobrança viram receita na entrada e despesa na saída", () => {
        for (const entryType of ["DIRECT", "ACCRUAL", "CLAIM_OPENING"] as const) {
            assert.equal(resolveKind(WALLET_ENTRY_TYPES, entryType, "CREDIT"), "INCOME", entryType);
            assert.equal(resolveKind(WALLET_ENTRY_TYPES, entryType, "DEBIT"), "EXPENSE", entryType);
        }
    });

    it("carteira: quitações, pagamento e recebimento de cobrança são SETTLEMENT", () => {
        assert.equal(resolveKind(WALLET_ENTRY_TYPES, "SETTLEMENT", "DEBIT"), "SETTLEMENT");
        assert.equal(resolveKind(WALLET_ENTRY_TYPES, "CLAIM_PAYMENT", "DEBIT"), "SETTLEMENT");
        assert.equal(resolveKind(WALLET_ENTRY_TYPES, "CLAIM_RECEIPT", "CREDIT"), "SETTLEMENT");
    });

    it("cartão: lançamento direto, provisão e abertura de cobrança são compra em qualquer lado", () => {
        for (const entryType of ["DIRECT", "ACCRUAL", "CLAIM_OPENING"] as const) {
            assert.equal(resolveKind(CARD_ENTRY_TYPES, entryType, "DEBIT"), "PURCHASE", entryType);
            assert.equal(resolveKind(CARD_ENTRY_TYPES, entryType, "CREDIT"), "PURCHASE", entryType);
        }
    });

    it("cartão: quitações, pagamento e recebimento de cobrança são SETTLEMENT", () => {
        for (const entryType of ["SETTLEMENT", "CLAIM_PAYMENT", "CLAIM_RECEIPT"] as const) {
            assert.equal(resolveKind(CARD_ENTRY_TYPES, entryType, "CREDIT"), "SETTLEMENT", entryType);
        }
    });

    it("transferência, ajuste e estorno mantêm a natureza nas duas contas", () => {
        for (const entryTypes of [WALLET_ENTRY_TYPES, CARD_ENTRY_TYPES]) {
            assert.equal(resolveKind(entryTypes, "TRANSFER", "DEBIT"), "TRANSFER");
            assert.equal(resolveKind(entryTypes, "ADJUSTMENT", "CREDIT"), "ADJUSTMENT");
            assert.equal(resolveKind(entryTypes, "REVERSAL", "CREDIT"), "REVERSAL");
        }
    });
});
