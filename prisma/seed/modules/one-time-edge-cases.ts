/** Acordos pontuais em cada situação, com e sem meio de pagamento, editado, cancelado e na virada do ano. */
import { MovementDirection } from "../../generated/prisma/enums";
import { addAmountDelta, createAccrual, createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createTransfer, reverseEntry } from "../factories/entry.factory";
import { createOneTime, type OneTimeInput } from "../factories/one-time.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import {
  CASE_AMOUNT,
  ONE_TIME_CASE_USER,
  ONE_TIME_CASES as CASES,
} from "../presets/planner-cases.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";
import { civilToUtcDate } from "@/lib/civil-date";

export const oneTimeEdgeCasesModule: SeedModule = {
  name: "one-time-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const { today, day, inMonth, inYear, cardCycle } = ctx.timeline;
    const space = await createUser(prisma, ctx.passwordHash, ONE_TIME_CASE_USER);
    const root = await createCategory(prisma, space, { name: "Despesas" });
    const category = await createCategory(prisma, space, { name: "Serviços", parentId: root.id });
    const oldCategory = await createCategory(prisma, space, { name: "Reformas", parentId: root.id });
    const wallet = await createWallet(prisma, space, {
      name: "Conta corrente",
      initialBalance: { amount: 500000, date: at(inMonth(-6, 1)) },
    });
    const oldWallet = await createWallet(prisma, space, { name: "Conta encerrada" });
    const { closingDay, dueDay, opens } = cardCycle();
    const card = await createCreditCard(prisma, space, {
      name: "Cartão dos pontuais",
      limit: 500000,
      closingDay,
      dueDay,
      startsAt: opens(-3),
    });

    const oneTime = (name: string, dueDate: string, extra: Partial<OneTimeInput> = {}) =>
      createOneTime(prisma, space, {
        name,
        dueDate,
        amount: CASE_AMOUNT,
        categoryId: category.id,
        ...extra,
      });

    for (const { name, nature, due, paid, paidOn = 0 } of CASES.states) {
      const account = await oneTime(name, day(due), { nature, isPosted: paid !== undefined });
      if (!paid) continue;
      await createSettlement(prisma, {
        walletBalanceId: wallet.id,
        commitmentBalanceId: account.id,
        description: name,
        amount: paid,
        dueDate: at(day(paidOn)),
        competanceDate: at(day(due)),
        nature,
      });
    }

    // Meio de pagamento sugerido, inclusive o que deixou de existir
    const { onWallet, onCard, archivedWallet, archivedCategory, paidOnCard, uncategorized, withoutAmount, withoutAmountLate, posted } = CASES;
    await oneTime(onWallet.name, day(onWallet.due), { paymentMethodId: wallet.id });
    await oneTime(onCard.name, day(onCard.due), { paymentMethodId: card.id });
    await oneTime(archivedWallet.name, day(archivedWallet.due), { paymentMethodId: oldWallet.id });
    await oneTime(archivedCategory.name, day(archivedCategory.due), { categoryId: oldCategory.id });

    const charged = await oneTime(paidOnCard.name, day(paidOnCard.due), { paymentMethodId: card.id, isPosted: true });
    await createTransfer(prisma, {
      fromBalanceId: card.id,
      toBalanceId: charged.id,
      description: paidOnCard.name,
      amount: CASE_AMOUNT,
      date: at(day(paidOnCard.due)),
    });

    await oneTime(uncategorized.name, day(uncategorized.due), { categoryId: null });
    for (const { name, due } of [withoutAmount, withoutAmountLate]) await oneTime(name, day(due), { amount: undefined });
    await oneTime(posted.name, day(posted.due), { isPosted: true });

    await oneTime(CASES.yearEnd.name, inYear(0, 12, 31));
    await oneTime(CASES.newYear.name, inYear(1, 1, 1));
    await oneTime(CASES.leapDay.name, inYear(1, 2, 29));

    // Editado antes de DEC-039: o razão não apaga, então a conta foi estornada e lançada de novo
    const { edited, cancelled } = CASES;
    const [oldDate, newDate] = [day(edited.from), day(edited.due)];
    const raise = 5000;
    const moved = await oneTime(edited.name, oldDate, { isPosted: true });
    await reverseEntry(prisma, {
      originalEntryId: moved.accrualId!,
      balanceId: moved.id,
      counterpartBalanceId: category.id,
      description: `Estorno: ${edited.name}`,
      amount: CASE_AMOUNT,
      originalDirection: MovementDirection.DEBIT,
      date: at(oldDate),
    });
    await createAccrual(prisma, {
      commitmentBalanceId: moved.id,
      categoryBalanceId: category.id,
      description: edited.name,
      amount: CASE_AMOUNT + raise,
      dueDate: at(newDate),
    });
    const startsAt = civilToUtcDate(newDate);
    await prisma.agreement.update({
      where: { balanceId: moved.id },
      data: {
        startsAt,
        endsAt: startsAt,
        rules: { updateMany: { where: {}, data: { effectiveFrom: startsAt, dueDay: startsAt.getUTCDate() } } },
      },
    });
    await addAmountDelta(prisma, {
      balanceId: moved.id,
      amount: raise,
      effectiveAt: today,
      reason: "Valor alterado",
    });

    const dropped = await oneTime(cancelled.name, day(cancelled.due));

    await prisma.balance.updateMany({
      where: { id: { in: [dropped.id, oldWallet.id, oldCategory.id] } },
      data: { removedAt: new Date() },
    });
  },
};
