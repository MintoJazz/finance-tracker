/** Estados das telas de cartão que o cenário da Ana não cobre. Datas relativas ao dia da carga. */
import { toCivilString } from "@/lib/civil-date";
import { MovementDirection } from "../../generated/prisma/enums";
import { createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createDirectEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import { CARD_EDGE_CASE_USER as USER, CARD_EDGE_CASES as CASES } from "../presets/card-fixtures.preset";
import type { SeedModule } from "../types";

export const cardEdgeCasesModule: SeedModule = {
  name: "card-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USER);
    const root = await createCategory(prisma, space, { name: "Despesas" });
    const category = await createCategory(prisma, space, { name: "Compras", parentId: root.id });
    const wallet = await createWallet(prisma, space, {
      name: "Conta corrente",
      initialBalance: { amount: 1000000, date: "2026-01-02T12:00:00Z" },
    });

    const now = new Date();
    const today = toCivilString(now);
    const [year, month] = today.split("-").map(Number);
    const day = Math.min(now.getDate(), 28);
    /** Dia civil no mês atual + `offset` meses. */
    const inMonth = (offset: number, dayOfMonth: number) =>
      toCivilString(new Date(year, month - 1 + offset, dayOfMonth, 12));
    // Fecha depois de hoje, para os lançamentos de hoje caírem na fatura aberta.
    const closingDay = Math.min(day + 3, 28);
    const dueDay = Math.min(closingDay + 5, 28);

    const card = (name: string, extra: Partial<Parameters<typeof createCreditCard>[2]> = {}) =>
      createCreditCard(prisma, space, {
        name,
        limit: 500000,
        closingDay,
        dueDay,
        startsAt: inMonth(-8, 1),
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

    // A competência diz qual fatura o pagamento quita; sem ela valeria a data do vencimento.
    const pay = (cardId: number, amount: number, date: string, invoiceDate: string) =>
      createSettlement(prisma, {
        walletBalanceId: wallet.id,
        commitmentBalanceId: cardId,
        description: "Pagamento de fatura",
        amount,
        dueDate: date,
        competanceDate: invoiceDate,
      });

    const invoices = await card(CASES.invoices);
    const at = (date: string) => `${date}T12:00:00Z`;
    await purchase(invoices.id, "Compra da fatura paga", 40000, at(inMonth(-3, day)));
    await pay(invoices.id, 40000, at(inMonth(-3, dueDay)), at(inMonth(-3, day)));
    await purchase(invoices.id, "Compra da fatura paga em parte", 60000, at(inMonth(-2, day)));
    await pay(invoices.id, 20000, at(inMonth(-2, dueDay)), at(inMonth(-2, day)));
    await purchase(invoices.id, "Compra da fatura vencida", 35000, at(inMonth(-1, day)));
    for (let index = 1; index <= CASES.openEntryCount; index++) {
      await purchase(
        invoices.id,
        `Compra ${String(index).padStart(2, "0")} da fatura aberta`,
        index * 1000,
        now.toISOString()
      );
    }

    await card(CASES.empty);

    const archived = await card(CASES.archived);
    await purchase(archived.id, "Última compra", 15000, at(inMonth(-4, day)));
    await pay(archived.id, 15000, at(inMonth(-4, dueDay)), at(inMonth(-4, day)));
    await prisma.balance.update({ where: { id: archived.id }, data: { removedAt: new Date() } });

    const short = await card(CASES.short, {
      startsAt: inMonth(-1, 1),
      endsAt: inMonth(1, 28),
    });
    await purchase(short.id, "Compra do primeiro ciclo", 12000, at(inMonth(-1, day)));
  },
};
