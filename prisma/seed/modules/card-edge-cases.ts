/** Estados das telas de cartão que o cenário da Ana não cobre. Datas relativas ao dia da carga. */
import { MovementDirection } from "../../generated/prisma/enums";
import { createCategory } from "../factories/category.factory";
import { createCreditCard, payInvoice } from "../factories/credit-card.factory";
import { createDirectEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { CARD_EDGE_CASE_USER as USER, CARD_EDGE_CASES as CASES } from "../presets/card-fixtures.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const cardEdgeCasesModule: SeedModule = {
  name: "card-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USER);
    const root = await createCategory(prisma, space, { name: "Despesas" });
    const category = await createCategory(prisma, space, { name: "Compras", parentId: root.id });
    const { today, inYear, inMonth, upToToday, cardCycle } = ctx.timeline;
    const wallet = await createWallet(prisma, space, {
      name: "Conta corrente",
      initialBalance: { amount: 1000000, date: at(inMonth(-15, 1)) },
    });
    const { closingDay, dueDay, opens, closes, due } = cardCycle();

    const card = (name: string, extra: Partial<Parameters<typeof createCreditCard>[2]> = {}) =>
      createCreditCard(prisma, space, {
        name,
        limit: 500000,
        closingDay,
        dueDay,
        startsAt: opens(-8),
        ...extra,
      });

    const purchase = (cardId: number, description: string, amount: number, date: string) =>
      createDirectEntry(prisma, {
        balanceId: cardId,
        counterpartBalanceId: category.id,
        description,
        amount,
        direction: MovementDirection.DEBIT,
        date,
      });

    /** Paga a fatura `invoice` no vencimento: 0 é a aberta, -1 a que acabou de vencer. */
    const pay = (cardId: number, invoice: number, amount?: number) =>
      payInvoice(prisma, {
        walletId: wallet.id,
        cardId,
        from: opens(invoice),
        to: closes(invoice),
        paidOn: due(invoice),
        amount,
      });

    const invoices = await card(CASES.invoices);
    await purchase(invoices.id, "Compra da fatura paga", 40000, at(opens(-3)));
    await pay(invoices.id, -3);
    await purchase(invoices.id, "Compra da fatura paga em parte", 60000, at(closes(-2)));
    await pay(invoices.id, -2, 20000);
    await purchase(invoices.id, "Compra da fatura vencida", 35000, at(closes(-1)));
    for (let index = 1; index <= CASES.openEntryCount; index++) {
      await purchase(
        invoices.id,
        `Compra ${String(index).padStart(2, "0")} da fatura aberta`,
        index * 1000,
        at(today)
      );
    }

    await card(CASES.empty);

    const archived = await card(CASES.archived);
    await purchase(archived.id, "Última compra", 15000, at(opens(-4)));
    await pay(archived.id, -4);
    await prisma.balance.update({ where: { id: archived.id }, data: { removedAt: new Date() } });

    const short = await card(CASES.short, { startsAt: opens(-1), endsAt: closes(1) });
    await purchase(short.id, "Compra do primeiro ciclo", 12000, at(opens(-1)));

    const yearTurn = await card(CASES.yearTurn, {
      startsAt: inYear(-1, 10, 1),
      closingDay: 25,
      dueDay: 1,
    });
    await purchase(yearTurn.id, "Compra de fim de ano", 28000, at(inYear(-1, 12, 29)));
    await payInvoice(prisma, {
      walletId: wallet.id,
      cardId: yearTurn.id,
      from: inYear(-1, 12, 26),
      to: inYear(0, 1, 25),
      paidOn: upToToday(inYear(0, 2, 1)),
    });
  },
};
