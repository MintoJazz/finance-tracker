import type { CycleWindowBoundaries } from "@/domain/cycles/core/cycle.types";
import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import {
    BalanceType,
    EntryType,
    MovementDirection,
    Prisma,
} from "@/prisma/generated/prisma/client";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import { bindCycleQueries } from "../instances";

/**
 * Integração do `aggregateCycles` (motor de ciclos).
 *
 * Cada caso roda numa transação que SEMPRE sofre rollback: nada é gravado no banco.
 * Semântica verificada (m' = amount * polaridade; m' > 0 aumenta o saldo, m' < 0 reduz):
 * - recognized: tipos que criam saldo + pernas m' > 0 de liquidação/transferência;
 * - paid: pernas m' < 0 de liquidação; transferred: pernas m' < 0 de transferência;
 * - remaining: soma com sinal de tudo (independe do tipo).
 */

class Rollback extends Error {}

async function inRollback(fn: (tx: Prisma.TransactionClient) => Promise<void>) {
    try {
        await prisma.$transaction(
            async (tx) => {
                await fn(tx);
                throw new Rollback();
            },
            { timeout: 30_000 }
        );
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    }
}

const NOV_15 = new Date("2026-11-15T12:00:00.000Z");
const TODAY = new Date("2026-11-21T12:00:00.000Z");

function window(
    from: [number, number, number],
    to: [number, number, number],
    due: [number, number, number]
): CycleWindowBoundaries {
    const d = ([y, m, day]: [number, number, number]) => new Date(y, m - 1, day);
    const iso = ([y, m, day]: [number, number, number]) =>
        `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return {
        range: { from: iso(from), to: iso(to) },
        beginsAt: d(from),
        endsAt: d(to),
        closingDate: d(to),
        dueDate: d(due),
        label: "spec",
        rule: {
            id: 0,
            agreementId: 0,
            dueDay: due[2],
            dueMonth: null,
            closingDay: to[2],
            closingMonth: null,
            effectiveFrom: d(from),
        },
        isBridgeCycle: false,
    };
}

const OCTOBER = window([2026, 10, 1], [2026, 10, 31], [2026, 11, 5]); // vencido em TODAY
const NOVEMBER = window([2026, 11, 1], [2026, 11, 30], [2026, 12, 5]); // em curso em TODAY
const DECEMBER = window([2026, 12, 1], [2026, 12, 31], [2027, 1, 5]);

type Leg = { balanceId: number; amount: number; direction: MovementDirection };
const debit = (balanceId: number, amount: number): Leg => ({
    balanceId,
    amount: -Math.abs(amount),
    direction: "DEBIT",
});
const credit = (balanceId: number, amount: number): Leg => ({
    balanceId,
    amount: Math.abs(amount),
    direction: "CREDIT",
});

async function setup(tx: Prisma.TransactionClient) {
    const context = await tx.financialContext.create({ data: { name: "spec-cycles" } });
    const balance = (name: string, balanceType: BalanceType) =>
        tx.balance
            .create({ data: { contextId: context.id, name, balanceType } })
            .then((b) => b.id);

    const ids = {
        payable: await balance("Obrigação", "PAYABLE"),
        receivable: await balance("Direito", "RECEIVABLE"),
        card: await balance("Cartão", "CREDIT"),
        wallet: await balance("Carteira", "WALLET"),
        category: await balance("Categoria", "CATEGORY"),
        installment: await balance("Parcelamento", "INSTALLMENT"),
    };

    const entry = (type: EntryType, legs: Leg[], competanceDate = NOV_15) =>
        tx.entry.create({
            data: {
                description: `spec ${type}`,
                type,
                dueDate: competanceDate,
                competanceDate,
                movements: { create: legs },
            },
        });

    const queries = bindCycleQueries(tx);
    const filtered = (
        balanceId: number,
        balanceType: BalanceType,
        statuses: CycleStatus[]
    ) =>
        queries.aggregateCycles({
            balanceId,
            contextId: context.id,
            balanceType,
            windows: [NOVEMBER],
            today: TODAY,
            isOnce: false,
            statuses,
        });

    const cycle = async (
        balanceId: number,
        balanceType: BalanceType,
        win: CycleWindowBoundaries = NOVEMBER
    ) => {
        const [row] = await queries.aggregateCycles({
            balanceId,
            contextId: context.id,
            balanceType,
            windows: [win],
            today: TODAY,
            isOnce: false,
        });
        assert.ok(row, "o ciclo deve existir");
        return row;
    };

    /** Contrato do `payable` com valor esperado de 85,00 desde janeiro. */
    const expectedAmount = async () => {
        await tx.agreement.create({
            data: {
                balanceId: ids.payable,
                startsAt: new Date("2026-01-01T00:00:00.000Z"),
                amountEntries: {
                    create: { amount: 8500, effectiveAt: new Date("2026-01-01T00:00:00.000Z") },
                },
            },
        });
    };

    /** Contrato mensal do cartão: fecha no dia 20, vence no dia 25. */
    const cardAgreement = () =>
        tx.agreement.create({
            data: {
                balanceId: ids.card,
                startsAt: new Date("2026-01-01T00:00:00.000Z"),
                rules: {
                    create: {
                        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
                        closingDay: 20,
                        dueDay: 25,
                    },
                },
            },
        });

    return { context, queries, ids, entry, cycle, filtered, expectedAmount, cardAgreement };
}

describe("CyclePrismaQueries.aggregateCycles - semântica por sinal", () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    it("obrigação quitada: provisão 100 + liquidação 100 => PAID", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.payable, 100), credit(ids.category, 100)]);
            await entry("SETTLEMENT", [debit(ids.wallet, 100), credit(ids.payable, 100)]);

            const c = await cycle(ids.payable, "PAYABLE");
            assert.equal(c.recognizedAmount, 100);
            assert.equal(c.paidAmount, 100);
            assert.equal(c.transferredAmount, 0);
            assert.equal(c.remainingAmount, 0);
            assert.equal(c.totalAmount, 100);
            assert.equal(c.status, "PAID");
        }));

    it("obrigação com pagamento parcial => PARTIAL", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.payable, 100), credit(ids.category, 100)]);
            await entry("SETTLEMENT", [debit(ids.wallet, 40), credit(ids.payable, 40)]);

            const c = await cycle(ids.payable, "PAYABLE");
            assert.equal(c.totalAmount, 100);
            assert.equal(c.paidAmount, 40);
            assert.equal(c.remainingAmount, 60);
            assert.equal(c.status, "PARTIAL");
        }));

    it("fatura de cartão: dívida recebida por TRANSFER entra no total, o pagamento parcial só no pago", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            // compra no cartão
            await entry("DIRECT", [debit(ids.card, 100), credit(ids.category, 100)]);
            // dívida de outra obrigação que passa para o cartão (aumenta o saldo do cartão)
            await entry("TRANSFER", [debit(ids.card, 50), credit(ids.payable, 50)]);
            // pagamento parcial da fatura
            await entry("SETTLEMENT", [debit(ids.wallet, 100), credit(ids.card, 100)]);

            const c = await cycle(ids.card, "CREDIT");
            assert.equal(c.recognizedAmount, 150);
            assert.equal(c.totalAmount, 150);
            assert.equal(c.paidAmount, 100);
            assert.equal(c.transferredAmount, 0);
            assert.equal(c.remainingAmount, 50);
            assert.equal(c.status, "PARTIAL");
        }));

    it("fatura paga por inteiro com dívida recebida por TRANSFER => PAID", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("DIRECT", [debit(ids.card, 100), credit(ids.category, 100)]);
            await entry("TRANSFER", [debit(ids.card, 50), credit(ids.payable, 50)]);
            await entry("SETTLEMENT", [debit(ids.wallet, 150), credit(ids.card, 150)]);

            const c = await cycle(ids.card, "CREDIT");
            assert.equal(c.totalAmount, 150);
            assert.equal(c.paidAmount, 150);
            assert.equal(c.remainingAmount, 0);
            assert.equal(c.status, "PAID");
        }));

    it("obrigação cuja dívida saiu por TRANSFER => TRANSFERRED (não PAID)", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.payable, 50), credit(ids.category, 50)]);
            await entry("TRANSFER", [debit(ids.card, 50), credit(ids.payable, 50)]);

            const c = await cycle(ids.payable, "PAYABLE");
            assert.equal(c.recognizedAmount, 50);
            assert.equal(c.totalAmount, 50);
            assert.equal(c.paidAmount, 0);
            assert.equal(c.transferredAmount, 50);
            assert.equal(c.remainingAmount, 0);
            assert.equal(c.status, "TRANSFERRED");
        }));

    it("parcelamento em fatura: a dívida da parcela passa ao cartão => TRANSFERRED e o cartão a reconhece", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.installment, 50), credit(ids.category, 50)]);
            await entry("TRANSFER", [credit(ids.installment, 50), debit(ids.card, 50)]);

            const parcela = await cycle(ids.installment, "INSTALLMENT");
            assert.equal(parcela.recognizedAmount, 50);
            assert.equal(parcela.paidAmount, 0);
            assert.equal(parcela.transferredAmount, 50);
            assert.equal(parcela.remainingAmount, 0);
            assert.equal(parcela.status, "TRANSFERRED");

            const fatura = await cycle(ids.card, "CREDIT");
            assert.equal(fatura.totalAmount, 50);
            assert.equal(fatura.remainingAmount, 50);
        }));

    it("ciclo transferido acompanha a fatura de destino: em aberto, parcial, quitada", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle, filtered, cardAgreement } = await setup(tx);
            await cardAgreement();
            await entry("ACCRUAL", [debit(ids.installment, 50), credit(ids.category, 50)]);
            await entry("TRANSFER", [credit(ids.installment, 50), debit(ids.card, 50)]);
            // outra compra na mesma fatura: pagar só o valor da parcela não a quita
            await entry("DIRECT", [debit(ids.card, 100), credit(ids.category, 100)]);
            const parcela = () => cycle(ids.installment, "INSTALLMENT");
            assert.equal((await parcela()).status, "TRANSFERRED");

            await entry("SETTLEMENT", [debit(ids.wallet, 50), credit(ids.card, 50)]);
            assert.equal((await parcela()).status, "TRANSFERRED");

            await entry("SETTLEMENT", [debit(ids.wallet, 100), credit(ids.card, 100)]);
            const c = await parcela();
            assert.equal(c.status, "PAID");
            // os valores continuam os do ciclo: transferido não vira pago
            assert.equal(c.paidAmount, 0);
            assert.equal(c.transferredAmount, 50);

            assert.equal((await filtered(ids.installment, "INSTALLMENT", ["PAID"])).length, 1);
            assert.equal((await filtered(ids.installment, "INSTALLMENT", ["TRANSFERRED"])).length, 0);
        }));

    it("a fatura de destino é a da competência: quitar outra fatura não paga a parcela", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle, cardAgreement } = await setup(tx);
            await cardAgreement();
            // 25/11 está em novembro no parcelamento, mas na fatura que fecha em 20/12
            const nov25 = new Date("2026-11-25T12:00:00.000Z");
            await entry("ACCRUAL", [debit(ids.installment, 50), credit(ids.category, 50)], nov25);
            await entry("TRANSFER", [credit(ids.installment, 50), debit(ids.card, 50)], nov25);
            await entry("DIRECT", [debit(ids.card, 50), credit(ids.category, 50)]);
            await entry("SETTLEMENT", [debit(ids.wallet, 50), credit(ids.card, 50)]);
            assert.equal((await cycle(ids.installment, "INSTALLMENT")).status, "TRANSFERRED");

            await entry("SETTLEMENT", [debit(ids.wallet, 50), credit(ids.card, 50)], nov25);
            assert.equal((await cycle(ids.installment, "INSTALLMENT")).status, "PAID");
        }));

    it("fatura de destino vencida em aberto => OVERDUE, para qualquer compromisso", () =>
        inRollback(async (tx) => {
            const { context, queries, ids, entry, cardAgreement } = await setup(tx);
            await cardAgreement();
            const oct15 = new Date("2026-10-15T12:00:00.000Z"); // fatura vence em 25/10
            await entry("ACCRUAL", [debit(ids.payable, 50), credit(ids.category, 50)], oct15);
            await entry("TRANSFER", [debit(ids.card, 50), credit(ids.payable, 50)], oct15);

            const list = (statuses?: CycleStatus[]) =>
                queries.aggregateCycles({
                    balanceId: ids.payable,
                    contextId: context.id,
                    balanceType: "PAYABLE",
                    windows: [OCTOBER],
                    today: TODAY,
                    isOnce: false,
                    statuses,
                });
            const [c] = await list();
            assert.equal(c.status, "OVERDUE");
            assert.equal(c.isOverdue, true);
            assert.equal(c.remainingAmount, 0);
            assert.equal((await list(["OVERDUE"])).length, 1);
            assert.equal((await list(["PAID"])).length, 0);
        }));

    it("dívida repassada duas vezes acompanha o último destino", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle, cardAgreement } = await setup(tx);
            await cardAgreement();
            await tx.agreement.create({
                data: {
                    balanceId: ids.installment,
                    startsAt: new Date("2026-01-01T00:00:00.000Z"),
                    rules: {
                        create: { effectiveFrom: new Date("2026-01-01T00:00:00.000Z"), dueDay: 28 },
                    },
                },
            });
            await entry("ACCRUAL", [debit(ids.payable, 50), credit(ids.category, 50)]);
            await entry("TRANSFER", [credit(ids.payable, 50), debit(ids.installment, 50)]);
            await entry("TRANSFER", [credit(ids.installment, 50), debit(ids.card, 50)]);
            assert.equal((await cycle(ids.payable, "PAYABLE")).status, "TRANSFERRED");

            await entry("SETTLEMENT", [debit(ids.wallet, 50), credit(ids.card, 50)]);
            assert.equal((await cycle(ids.payable, "PAYABLE")).status, "PAID");
        }));

    it("parcelamento mês a mês: liquidação da carteira => PAID", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.installment, 50), credit(ids.category, 50)]);
            await entry("SETTLEMENT", [debit(ids.wallet, 50), credit(ids.installment, 50)]);

            const parcela = await cycle(ids.installment, "INSTALLMENT");
            assert.equal(parcela.paidAmount, 50);
            assert.equal(parcela.transferredAmount, 0);
            assert.equal(parcela.remainingAmount, 0);
            assert.equal(parcela.status, "PAID");
        }));

    it("filtro por status respeita o sentido da perna (PAID / TRANSFERRED)", () =>
        inRollback(async (tx) => {
            const { ids, entry, filtered } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.payable, 50), credit(ids.category, 50)]);
            await entry("DIRECT", [debit(ids.card, 100), credit(ids.category, 100)]);
            // dívida da obrigação passa para o cartão (reduz a obrigação, aumenta o cartão)
            await entry("TRANSFER", [debit(ids.card, 50), credit(ids.payable, 50)]);

            // obrigação de origem: transferida, nunca paga
            assert.equal((await filtered(ids.payable, "PAYABLE", ["TRANSFERRED"])).length, 1);
            assert.equal((await filtered(ids.payable, "PAYABLE", ["PAID"])).length, 0);
            // cartão que recebeu a dívida: nem paga, nem transferida
            assert.equal((await filtered(ids.card, "CREDIT", ["TRANSFERRED"])).length, 0);
            assert.equal((await filtered(ids.card, "CREDIT", ["PAID"])).length, 0);
            assert.equal((await filtered(ids.card, "CREDIT", ["PARTIAL"])).length, 0);
        }));

    it("não projeta no passado: ciclo vencido sem lançamento => UNRECORDED com valores zerados", () =>
        inRollback(async (tx) => {
            const { ids, cycle, expectedAmount } = await setup(tx);
            await expectedAmount();
            const c = await cycle(ids.payable, "PAYABLE", OCTOBER);
            assert.equal(c.status, "UNRECORDED");
            assert.equal(c.totalAmount, 0);
            assert.equal(c.remainingAmount, 0);
            // O previsto vem à parte, só como referência.
            assert.ok(c.expectedAmount > 0);
            assert.equal(c.isOverdue, false);
        }));

    it("só com a dispensa (ajuste zero) => WAIVED, na leitura e no filtro; outro lançamento muda a situação", () =>
        inRollback(async (tx) => {
            const { context, queries, ids, entry, cycle, expectedAmount } = await setup(tx);
            await expectedAmount();
            const IN_OCTOBER = new Date("2026-10-15T12:00:00.000Z");
            const statusesOf = async (statuses: CycleStatus[]) =>
                (await queries.aggregateCycles({ balanceId: ids.payable, contextId: context.id, balanceType: "PAYABLE", windows: [OCTOBER], today: TODAY, isOnce: false, statuses })).map((c) => c.status);

            await entry("ADJUSTMENT", [{ balanceId: ids.payable, amount: 0, direction: "CREDIT" }], new Date("2026-10-01T12:00:00.000Z"));
            const waived = await cycle(ids.payable, "PAYABLE", OCTOBER);
            assert.deepEqual([waived.status, waived.totalAmount, waived.remainingAmount, waived.isOverdue], ["WAIVED", 0, 0, false]);
            assert.deepEqual(await statusesOf(["WAIVED"]), ["WAIVED"]);
            assert.deepEqual(await statusesOf(["UNRECORDED", "OPEN", "PENDING", "OVERDUE", "PAID", "SETTLED"]), []);

            await entry("ACCRUAL", [debit(ids.payable, 8500), credit(ids.category, 8500)], IN_OCTOBER);
            assert.equal((await cycle(ids.payable, "PAYABLE", OCTOBER)).status, "OVERDUE");
            assert.deepEqual(await statusesOf(["WAIVED"]), []);

            // Total zero por compensação não é dispensa.
            await entry("ADJUSTMENT", [credit(ids.payable, 8500)], IN_OCTOBER);
            assert.notEqual((await cycle(ids.payable, "PAYABLE", OCTOBER)).status, "WAIVED");
        }));

    it("ciclo em curso sem lançamento é projeção: valor esperado e OPEN", () =>
        inRollback(async (tx) => {
            const { ids, cycle, expectedAmount } = await setup(tx);
            await expectedAmount();
            const c = await cycle(ids.payable, "PAYABLE", NOVEMBER);
            assert.equal(c.status, "OPEN");
            assert.equal(c.totalAmount, 8500);
            assert.equal(c.remainingAmount, 8500);
        }));

    it("ciclo vencido com dívida reconhecida e sem pagamento continua OVERDUE", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle, expectedAmount } = await setup(tx);
            await expectedAmount();
            await entry("ACCRUAL", [debit(ids.payable, 8500), credit(ids.category, 8500)], new Date("2026-10-15T12:00:00.000Z"));
            const c = await cycle(ids.payable, "PAYABLE", OCTOBER);
            assert.equal(c.status, "OVERDUE");
            assert.equal(c.remainingAmount, 8500);
        }));

    it("filtro e ocultar projetadas: o não registrado é passado, não projeção", () =>
        inRollback(async (tx) => {
            const { context, queries, ids, expectedAmount } = await setup(tx);
            await expectedAmount();
            const base = {
                balanceId: ids.payable,
                contextId: context.id,
                balanceType: "PAYABLE" as const,
                windows: [OCTOBER, NOVEMBER, DECEMBER],
                today: TODAY,
                isOnce: false,
            };
            const overdue = await queries.aggregateCycles({ ...base, statuses: ["OVERDUE"] });
            assert.equal(overdue.length, 0);
            const unrecorded = await queries.aggregateCycles({ ...base, statuses: ["UNRECORDED"] });
            assert.deepEqual(unrecorded.map((c) => c.status), ["UNRECORDED"]);
            const withoutProjected = await queries.aggregateCycles({ ...base, includeProjected: false });
            assert.deepEqual(withoutProjected.map((c) => c.status), ["UNRECORDED"]);
        }));

    it("lista de compromisso sem passado vazio: includeUnrecorded=false omite o ciclo vencido sem lançamento", () =>
        inRollback(async (tx) => {
            const { context, queries, ids, entry, expectedAmount } = await setup(tx);
            await expectedAmount();
            const SEPTEMBER = window([2026, 9, 1], [2026, 9, 30], [2026, 10, 5]);
            await entry("ACCRUAL", [debit(ids.payable, 8500), credit(ids.category, 8500)], new Date("2026-09-15T12:00:00.000Z"));
            const rows = await queries.aggregateCycles({
                balanceId: ids.payable,
                contextId: context.id,
                balanceType: "PAYABLE",
                windows: [SEPTEMBER, OCTOBER, NOVEMBER, DECEMBER],
                today: TODAY,
                isOnce: false,
                includeUnrecorded: false,
            });
            // Setembro tem lançamento (atrasado), outubro venceu vazio (some), novembro e dezembro são projeção.
            assert.deepEqual(rows.map((c) => c.status), ["OVERDUE", "OPEN", "PROJECTED"]);
        }));

    it("janela fechada à espera do pagamento, sem valor definido => PENDING, também no filtro; o cartão vazio, não", () =>
        inRollback(async (tx) => {
            const { ids, context, queries } = await setup(tx);
            const today = new Date(NOVEMBER.dueDate);
            const win = { ...NOVEMBER, range: { ...NOVEMBER.range, to: "2026-11-02" }, dueDate: today };
            const statusOf = async (balanceId: number, balanceType: BalanceType, statuses?: ["PENDING"]) =>
                (await queries.aggregateCycles({ balanceId, contextId: context.id, balanceType, windows: [win], today, isOnce: false, statuses })).map((c) => [c.status, c.totalAmount]);
            assert.deepEqual(await statusOf(ids.payable, "PAYABLE"), [["PENDING", 0]]);
            assert.deepEqual(await statusOf(ids.payable, "PAYABLE", ["PENDING"]), [["PENDING", 0]]);
            assert.deepEqual(await statusOf(ids.card, "CREDIT"), [["OPEN", 0]]);
        }));

    it("janela futura sem movimentos => PROJECTED", () =>
        inRollback(async (tx) => {
            const { ids, cycle } = await setup(tx);
            const c = await cycle(ids.payable, "PAYABLE", DECEMBER);
            assert.equal(c.movementsCount, 0);
            assert.equal(c.status, "PROJECTED");
        }));

    it("cobrança (claim): abertura, pagamento e recebimento mantêm os números", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("CLAIM_OPENING", [debit(ids.payable, 80), credit(ids.receivable, 80)]);
            await entry("CLAIM_PAYMENT", [debit(ids.wallet, 80), credit(ids.payable, 80)]);
            await entry("CLAIM_RECEIPT", [debit(ids.receivable, 80), credit(ids.wallet, 80)]);

            const payable = await cycle(ids.payable, "PAYABLE");
            assert.equal(payable.recognizedAmount, 80);
            assert.equal(payable.paidAmount, 80);
            assert.equal(payable.transferredAmount, 0);
            assert.equal(payable.remainingAmount, 0);
            assert.equal(payable.status, "PAID");

            const receivable = await cycle(ids.receivable, "RECEIVABLE");
            assert.equal(receivable.recognizedAmount, 80);
            assert.equal(receivable.paidAmount, 80);
            assert.equal(receivable.transferredAmount, 0);
            assert.equal(receivable.remainingAmount, 0);
            assert.equal(receivable.status, "PAID");
        }));

    it("settlementDate retorna Entry.dueDate (data real do pagamento) quando diferente de competanceDate", () =>
        inRollback(async (tx) => {
            const { ids, entry, cycle } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.payable, 100), credit(ids.category, 100)], NOV_15);

            // Pago com atraso em 10/dez (dueDate), mas ancorado na competência de novembro (NOV_15)
            const actualPaymentDate = new Date("2026-12-10T12:00:00.000Z");
            await tx.entry.create({
                data: {
                    description: "pagamento atrasado",
                    type: "SETTLEMENT",
                    dueDate: actualPaymentDate,
                    competanceDate: NOV_15,
                    movements: {
                        create: [debit(ids.wallet, 100), credit(ids.payable, 100)],
                    },
                },
            });

            const c = await cycle(ids.payable, "PAYABLE", NOVEMBER);
            assert.equal(c.status, "PAID");
            assert.equal(c.settlementDate?.toISOString().slice(0, 10), "2026-12-10");
        }));

    it("isolamento de tenant: balanceId de outro contexto retorna vazio em aggregateCycles e findCycleRulesInWindow", () =>
        inRollback(async (tx) => {
            const { queries, ids, entry } = await setup(tx);
            await entry("ACCRUAL", [debit(ids.payable, 100), credit(ids.category, 100)]);
            await tx.agreement.create({
                data: {
                    balanceId: ids.payable,
                    frequency: "MONTHLY",
                    interval: 1,
                    startsAt: new Date("2026-01-01"),
                    rules: {
                        create: { effectiveFrom: new Date("2026-01-01"), dueDay: 5, closingDay: 30 },
                    },
                },
            });

            const otherContext = await tx.financialContext.create({
                data: { name: "spec-cycles-other-context" },
            });

            const foreignRules = await queries.findCycleRulesInWindow({
                agreementId: ids.payable,
                contextId: otherContext.id,
                from: new Date("2026-11-01"),
                to: new Date("2026-11-30"),
            });
            assert.deepEqual(foreignRules, []);

            const foreignCycles = await queries.aggregateCycles({
                balanceId: ids.payable,
                contextId: otherContext.id,
                balanceType: "PAYABLE",
                windows: [NOVEMBER, DECEMBER],
                today: TODAY,
                isOnce: false,
                includeProjected: true,
            });
            assert.deepEqual(foreignCycles, []);
        }));
});
