import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { MovementStatementRow } from "../repositories/movement-statement-prisma.fetcher";
import { CARD_ENTRY_TYPES, CardStatementItemMapper } from "./card-statement-item.mapper";
import { resolveKind, type LinkPeriodResolver } from "./statement-item.helpers";
import { WALLET_ENTRY_TYPES, WalletStatementItemMapper } from "./wallet-statement-item.mapper";

type PrismaEntryType = MovementStatementRow["entry"]["type"];
type PrismaBalanceType = MovementStatementRow["entry"]["movements"][number]["balance"]["balanceType"];

const OWN_BALANCE_ID = 1;

/** Linha mínima: a perna da conta exibida (`amount`) e uma contraparte (`counterpart`). */
function makeRow(opts: {
    amount: number;
    entryType: PrismaEntryType;
    counterpart?: {
        id?: number;
        balanceType: PrismaBalanceType;
        appearance?: { icon: string | null; color: string | null } | null;
        frequency?: "ONCE" | "MONTHLY";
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
                      agreement: opts.counterpart.frequency ? { frequency: opts.counterpart.frequency } : null,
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

const PERIOD = { from: "2026-11-04", to: "2026-12-03" };
const noPeriod: LinkPeriodResolver = () => null;
const toWalletItem = (row: MovementStatementRow, resolvePeriod = noPeriod) =>
    WalletStatementItemMapper.toListItem(row, resolvePeriod);
const toCardItem = (row: MovementStatementRow, resolvePeriod = noPeriod) =>
    CardStatementItemMapper.toListItem(row, resolvePeriod);

describe("Projeção comum (data, valor, vínculos)", () => {
    it("projeta data civil, valor absoluto, título e estorno", () => {
        const item = toWalletItem(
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

    it("liga o lançamento à conta do outro lado, só com a identidade dela", () => {
        const item = toWalletItem(
            makeRow({
                amount: -1500,
                entryType: "DIRECT",
                counterpart: {
                    id: 9,
                    balanceType: "CATEGORY",
                    appearance: { icon: "food", color: "orange" },
                },
            })
        );
        assert.deepEqual(item.links, [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 9, name: "Contraparte", icon: "food", color: "orange" },
                period: null,
            },
        ]);
    });

    it("traz todas as contas ligadas, uma vez cada, sem a exibida", () => {
        const row = makeRow({ amount: -1500, entryType: "DIRECT", counterpart: { id: 9, balanceType: "CATEGORY" } });
        const leg = row.entry.movements[1];
        const other = { ...leg, id: 102, balanceId: 10, balance: { ...leg.balance, id: 10, name: "Segunda" } };
        row.entry.movements.push(other, { ...other, id: 103 });

        assert.deepEqual(toWalletItem(row).links.map((link) => link.target.id), [9, 10]);
    });

    it("sem aparência própria, herda a da classificação, campo a campo", () => {
        const row = makeRow({
            amount: -1500,
            entryType: "SETTLEMENT",
            counterpart: { balanceType: "PAYABLE", appearance: { icon: "bolt", color: null } },
        });
        row.entry.movements[1].balance.parent = {
            appearance: null,
            parent: { appearance: { icon: "home", color: "blue" } },
        };
        const [link] = toWalletItem(row).links;
        assert.equal(link.target.icon, "bolt");
        assert.equal(link.target.color, "blue");
    });

    it("marca o acordo pontual, que não tem página; a recorrência fica como está", () => {
        const linkOf = (frequency: "ONCE" | "MONTHLY") =>
            toWalletItem(makeRow({ amount: -1500, entryType: "SETTLEMENT", counterpart: { balanceType: "PAYABLE", frequency } })).links[0];
        assert.equal(linkOf("ONCE").isOneTime, true);
        assert.equal("isOneTime" in linkOf("MONTHLY"), false);
    });

    it("sem outras pernas, não há vínculos", () => {
        const item = toWalletItem(makeRow({ amount: 100, entryType: "ADJUSTMENT", counterpart: null }));
        assert.deepEqual(item.links, []);
    });
});

describe("WalletStatementItemMapper", () => {
    it("débito direto é despesa, diminui o saldo e não é favorável", () => {
        const item = toWalletItem(
            makeRow({ amount: -1000, entryType: "DIRECT", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "EXPENSE");
        assert.equal(item.typeLabel, "Despesa");
        assert.equal(item.effect, "decrease");
        assert.equal(item.favorable, false);
        assert.equal(item.links[0].label, "Categoria");
    });

    it("crédito direto é receita, aumenta o saldo e é favorável", () => {
        const item = toWalletItem(
            makeRow({ amount: 1000, entryType: "DIRECT", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "INCOME");
        assert.equal(item.effect, "increase");
        assert.equal(item.favorable, true);
    });

    it("estorno a crédito aumenta o saldo mas não é favorável", () => {
        const item = toWalletItem(
            makeRow({ amount: 1000, entryType: "REVERSAL", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "REVERSAL");
        assert.equal(item.effect, "increase");
        assert.equal(item.favorable, false);
    });

    it("quitação se chama Pagamento e leva à fatura paga", () => {
        const row = makeRow({ amount: -1000, entryType: "SETTLEMENT", counterpart: { id: 7, balanceType: "CREDIT" } });
        const item = toWalletItem(row, (cardId) => (cardId === 7 ? PERIOD : null));
        assert.equal(item.kind, "SETTLEMENT");
        assert.equal(item.typeLabel, "Pagamento");
        assert.equal(item.links[0].label, "Fatura");
        assert.deepEqual(item.links[0].period, PERIOD);
    });

    it("cobrança recebida se chama Recebimento e é favorável", () => {
        const item = toWalletItem(
            makeRow({ amount: 1000, entryType: "CLAIM_RECEIPT", counterpart: { balanceType: "RECEIVABLE" } })
        );
        assert.equal(item.kind, "RECEIPT");
        assert.equal(item.typeLabel, "Recebimento");
        assert.equal(item.favorable, true);
    });

    it("sem saber qual é a fatura, o vínculo é só o cartão", () => {
        const item = toWalletItem(
            makeRow({ amount: -1000, entryType: "SETTLEMENT", counterpart: { balanceType: "CREDIT" } })
        );
        assert.equal(item.links[0].label, "Cartão");
        assert.equal(item.links[0].period, null);
    });

    it("transferência: a outra custódia é destino na saída e origem na entrada", () => {
        const out = toWalletItem(
            makeRow({ amount: -1000, entryType: "TRANSFER", counterpart: { balanceType: "WALLET" } })
        );
        const inn = toWalletItem(
            makeRow({ amount: 1000, entryType: "TRANSFER", counterpart: { balanceType: "RESERVE" } })
        );
        assert.equal(out.links[0].label, "Carteira de destino");
        assert.equal(inn.links[0].label, "Reserva de origem");
    });

    it("compromissos dizem o que são, e só cartão procura ciclo", () => {
        const labels = { PAYABLE: "Conta a pagar", RECEIVABLE: "Conta a receber", INSTALLMENT: "Parcelamento" } as const;
        for (const balanceType of ["PAYABLE", "RECEIVABLE", "INSTALLMENT"] as const) {
            const item = toWalletItem(
                makeRow({ amount: -1000, entryType: "CLAIM_PAYMENT", counterpart: { balanceType } }),
                () => PERIOD
            );
            assert.equal(item.links[0].label, labels[balanceType]);
            assert.equal(item.links[0].period, null);
        }
    });
});

describe("CardStatementItemMapper", () => {
    it("débito direto é compra, aumenta a dívida e não é favorável", () => {
        const item = toCardItem(
            makeRow({ amount: -1000, entryType: "DIRECT", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "PURCHASE");
        assert.equal(item.typeLabel, "Compra");
        assert.equal(item.effect, "increase");
        assert.equal(item.favorable, false);
    });

    it("pagamento de fatura reduz a dívida, é favorável e aponta quem pagou", () => {
        const item = toCardItem(
            makeRow({ amount: 1000, entryType: "SETTLEMENT", counterpart: { balanceType: "WALLET" } })
        );
        assert.equal(item.kind, "SETTLEMENT");
        assert.equal(item.typeLabel, "Pagamento de fatura");
        assert.equal(item.effect, "decrease");
        assert.equal(item.favorable, true);
        assert.equal(item.links[0].label, "Pago com");
    });

    it("estorno é favorável mesmo a débito", () => {
        const item = toCardItem(
            makeRow({ amount: -1000, entryType: "REVERSAL", counterpart: { balanceType: "CATEGORY" } })
        );
        assert.equal(item.kind, "REVERSAL");
        assert.equal(item.favorable, true);
    });
});

describe("Natureza do lançamento por conta (tabela de tipos de cada contexto)", () => {
    it("carteira: lançamento direto, provisão e abertura de cobrança viram receita na entrada e despesa na saída", () => {
        for (const entryType of ["DIRECT", "ACCRUAL", "CLAIM_OPENING"] as const) {
            assert.equal(resolveKind(WALLET_ENTRY_TYPES, entryType, "CREDIT"), "INCOME", entryType);
            assert.equal(resolveKind(WALLET_ENTRY_TYPES, entryType, "DEBIT"), "EXPENSE", entryType);
        }
    });

    it("carteira: quitação é pagamento na saída e recebimento na entrada", () => {
        for (const entryType of ["SETTLEMENT", "CLAIM_PAYMENT", "CLAIM_RECEIPT"] as const) {
            assert.equal(resolveKind(WALLET_ENTRY_TYPES, entryType, "DEBIT"), "SETTLEMENT", entryType);
            assert.equal(resolveKind(WALLET_ENTRY_TYPES, entryType, "CREDIT"), "RECEIPT", entryType);
        }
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
