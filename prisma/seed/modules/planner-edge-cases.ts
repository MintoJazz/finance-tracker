/** Um ciclo de recorrência em cada situação do planner, todos perto do dia da carga. */
import { BalanceType, EntryType, MovementDirection } from "../../generated/prisma/enums";
import {
  createAccrual,
  createAgreement,
  createSettlement,
  type AgreementInput,
} from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard, payInvoice } from "../factories/credit-card.factory";
import { createEntry, createTransfer } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import {
  CASE_AMOUNT,
  PLANNER_CASE_USER,
  PLANNER_CASES as CASES,
  type CycleCase,
} from "../presets/planner-cases.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

const dayOf = (civil: string) => Number(civil.slice(8));
const startOfMonth = (civil: string) => `${civil.slice(0, 7)}-01`;

export const plannerEdgeCasesModule: SeedModule = {
  name: "planner-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const { day, inMonth, upToToday, cardCycle } = ctx.timeline;
    const space = await createUser(prisma, ctx.passwordHash, PLANNER_CASE_USER);
    const root = await createCategory(prisma, space, { name: "Contas" });
    const category = await createCategory(prisma, space, { name: "Contas da casa", parentId: root.id });
    const wallet = await createWallet(prisma, space, {
      name: "Conta corrente",
      initialBalance: { amount: 500000, date: at(inMonth(-6, 1)) },
    });

    /** Começa no mês do vencimento: o ciclo do caso é o primeiro. */
    const recurrence = (name: string, dueDate: string, extra: Partial<AgreementInput> = {}) => {
      const startsAt = extra.startsAt ?? startOfMonth(dueDate);
      return createAgreement(prisma, space, {
        name,
        categoryId: category.id,
        amount: CASE_AMOUNT,
        startsAt,
        rules: [{ effectiveFrom: startsAt, dueDay: dayOf(dueDate) }],
        ...extra,
      });
    };

    const accrue = (accountId: number, name: string, dueDate: string, nature?: CycleCase["nature"]) =>
      createAccrual(prisma, {
        commitmentBalanceId: accountId,
        categoryBalanceId: category.id,
        description: name,
        amount: CASE_AMOUNT,
        dueDate: at(dueDate),
        nature,
      });

    const { uncategorized } = CASES;
    await recurrence(uncategorized.name, day(uncategorized.due), {
      categoryId: null,
      registeredAt: upToToday(startOfMonth(day(uncategorized.due))),
    });

    const recurrences: readonly CycleCase[] = CASES.recurrences;
    for (const { name, nature, due, unrecorded, waived, paid, paidOn = 0 } of recurrences) {
      const dueDate = day(due);
      const account = await recurrence(name, dueDate, {
        balanceType: nature === "RECEIVE" ? BalanceType.RECEIVABLE : BalanceType.PAYABLE,
        registeredAt: upToToday(startOfMonth(dueDate)),
        paymentMethods: [{ balanceId: wallet.id }],
      });
      // A dispensa fica no início do ciclo, com o dia em que foi registrada (DIR-DB-028)
      if (waived) {
        await createEntry(prisma, {
          description: `${nature === "RECEIVE" ? "Não houve recebimento" : "Não houve cobrança"}: ${name}`,
          type: EntryType.ADJUSTMENT,
          dueDate: new Date(at(day(0))),
          competanceDate: new Date(at(startOfMonth(dueDate))),
          lines: [{ balanceId: account.id, amount: 0, direction: MovementDirection.CREDIT }],
        });
      }
      if (unrecorded) continue;
      await accrue(account.id, name, dueDate, nature);
      if (!paid) continue;
      await createSettlement(prisma, {
        walletBalanceId: wallet.id,
        commitmentBalanceId: account.id,
        description: name,
        amount: paid,
        dueDate: at(day(paidOn)),
        competanceDate: at(dueDate),
        nature,
      });
    }

    const { registeredToday, disabledRecorded, disabledEmpty, open, closed, withoutAmount, projected, onCard } = CASES;
    await recurrence(registeredToday.name, day(registeredToday.due));

    const disabled = { isActive: false, registeredAt: day(-40) };
    const recorded = await recurrence(disabledRecorded.name, day(disabledRecorded.due), disabled);
    await accrue(recorded.id, disabledRecorded.name, day(disabledRecorded.due));
    await recurrence(disabledEmpty.name, day(disabledEmpty.due), disabled);

    const { closingDay, dueDay, opens, closes, due } = cardCycle();
    await recurrence(open.name, due(0), {
      startsAt: opens(0),
      rules: [{ effectiveFrom: opens(0), closingDay, dueDay }],
    });
    await recurrence(closed.name, day(closed.due), {
      startsAt: day(-20),
      rules: [
        { effectiveFrom: day(-20), closingDay: dayOf(day(-2)), dueDay: dayOf(day(closed.due)) },
      ],
    });
    await recurrence(withoutAmount.closed.name, day(withoutAmount.closed.due), {
      amount: undefined,
      startsAt: day(-20),
      rules: [{ effectiveFrom: day(-20), closingDay: dayOf(day(-2)), dueDay: dayOf(day(withoutAmount.closed.due)) }],
    });
    await recurrence(withoutAmount.unrecorded.name, day(withoutAmount.unrecorded.due), {
      amount: undefined,
      registeredAt: upToToday(startOfMonth(day(withoutAmount.unrecorded.due))),
    });
    await recurrence(projected.name, inMonth(1, 10));

    // Baixa no cartão: a dívida do ciclo passa para a fatura no mesmo dia de competência (DIR-DB-041)
    const card = await createCreditCard(prisma, space, {
      name: onCard.card,
      limit: 500000,
      closingDay,
      dueDay,
      startsAt: opens(-3),
    });
    const [firstCycle] = onCard.cycles;
    const subscription = await recurrence(onCard.name, closes(firstCycle.invoice), {
      paymentMethods: [{ balanceId: card.id }],
    });
    for (const { invoice, invoiceStatus } of onCard.cycles) {
      const dueDate = closes(invoice);
      await accrue(subscription.id, onCard.name, dueDate);
      await createTransfer(prisma, {
        fromBalanceId: card.id,
        toBalanceId: subscription.id,
        description: onCard.name,
        amount: CASE_AMOUNT,
        date: at(upToToday(dueDate)),
        competanceDate: at(dueDate),
      });
      if (invoiceStatus !== "PAID") continue;
      await payInvoice(prisma, {
        walletId: wallet.id,
        cardId: card.id,
        from: opens(invoice),
        to: dueDate,
        paidOn: due(invoice),
      });
    }
  },
};
