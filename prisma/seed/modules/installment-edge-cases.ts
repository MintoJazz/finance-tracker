/** Parcelamentos nas situações que o cenário da Ana não cobre. */
import { createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard, payInvoice } from "../factories/credit-card.factory";
import { createInstallment, type InstallmentInput } from "../factories/installment.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import {
  CASE_AMOUNT,
  INSTALLMENT_CASE_USER,
  INSTALLMENT_CASES as CASES,
} from "../presets/planner-cases.preset";
import type { SeedModule } from "../types";
import { addCivilMonths, at } from "../utils/timeline";

const PART = 7500;

export const installmentEdgeCasesModule: SeedModule = {
  name: "installment-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const { today, inMonth, repeatableDay, cardCycle } = ctx.timeline;
    const space = await createUser(prisma, ctx.passwordHash, INSTALLMENT_CASE_USER);
    const root = await createCategory(prisma, space, { name: "Despesas" });
    const category = await createCategory(prisma, space, { name: "Compras", parentId: root.id });
    const wallet = await createWallet(prisma, space, {
      name: "Conta corrente",
      initialBalance: { amount: 1000000, date: at(inMonth(-14, 1)) },
    });
    const oldWallet = await createWallet(prisma, space, { name: "Conta encerrada" });

    const installment = (
      { name, total }: { name: string; total: number },
      firstDueDate: string,
      extra: Partial<InstallmentInput> = {}
    ) =>
      createInstallment(prisma, space, {
        name,
        categoryId: category.id,
        firstDueDate,
        amounts: Array.from({ length: total }, () => CASE_AMOUNT),
        settlementWalletId: wallet.id,
        ...extra,
      });

    // Mês a mês
    const soon = repeatableDay(3);
    await installment(CASES.single, soon);
    await installment(CASES.prepaid, soon, { paidIndices: [0, 1, 2] });
    await installment(CASES.onWallet, soon, { suggestedWalletId: wallet.id });
    await installment(CASES.archivedWallet, soon, { suggestedWalletId: oldWallet.id });
    await installment(CASES.noCategory, soon, { categoryId: null });
    // Como nasciam antes de `DEC-045`; `npm run db:unpost-installments` os passa para a regra nova
    await installment(CASES.posted, soon, { postedIndices: [0, 1, 2] });
    await prisma.balance.update({ where: { id: oldWallet.id }, data: { removedAt: new Date() } });

    // Entre dois meses seguidos, sempre há um de 31 dias
    const lastDay = [-4, -5].map((month) => inMonth(month, 31)).find((date) => date.endsWith("31"));
    if (!lastDay) throw new Error("Nenhum mês de 31 dias para o carnê do dia 31.");
    await installment(CASES.day31, lastDay, { paidIndices: [0, 1, 2] });

    // Longo o bastante para atravessar anos. Fica fora do cartão: a view de parcelamentos relê as faturas a cada parcela
    const { long, lastInvoice, invoiceLate, invoicePartial } = CASES;
    await installment(long, addCivilMonths(soon, -long.paid), {
      paidIndices: Array.from({ length: long.paid }, (_, index) => index),
    });

    // Segunda parcela paga em parte: uma ainda a vencer, outra já vencida
    for (const [option, secondDue] of [
      [CASES.partial, soon],
      [CASES.partialLate, repeatableDay(-3)],
    ] as const) {
      const account = await installment(option, addCivilMonths(secondDue, -1), { paidIndices: [0], postedIndices: [1] });
      await createSettlement(prisma, {
        walletBalanceId: wallet.id,
        commitmentBalanceId: account.id,
        description: `Pagamento parcial ${option.name}`,
        amount: PART,
        dueDate: at(today),
        competanceDate: at(secondDue),
      });
    }

    // Na fatura: um cartão em dia, um com a última fatura vencida e um com ela paga em parte
    const { closingDay, dueDay, opens, closes, due } = cardCycle();
    const card = (name: string) =>
      createCreditCard(prisma, space, {
        name,
        limit: 1000000,
        closingDay,
        dueDay,
        startsAt: opens(-3),
      });
    const pay = (cardId: number, invoice: number, amount?: number) =>
      payInvoice(prisma, {
        walletId: wallet.id,
        cardId,
        from: opens(invoice),
        to: closes(invoice),
        paidOn: due(invoice),
        amount,
      });

    const onTime = await card("Cartão em dia");
    await installment(lastInvoice, closes(-lastInvoice.paid), { cardId: onTime.id });
    for (let invoice = -lastInvoice.paid; invoice < 0; invoice += 1) await pay(onTime.id, invoice);

    const late = await card("Cartão com fatura vencida");
    await installment(invoiceLate, closes(-1), { cardId: late.id });

    const partial = await card("Cartão com fatura paga em parte");
    await installment(invoicePartial, closes(-1), { cardId: partial.id });
    await pay(partial.id, -1, PART);
  },
};
