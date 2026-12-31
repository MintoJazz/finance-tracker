/** Pagamento das faturas da Ana, depois das compras e das parcelas. A do Itaú fica em atraso de propósito. */
import { payInvoice } from "../factories/credit-card.factory";
import { ANA_CREDIT_CARDS, ANA_WALLETS } from "../keys";
import { ENTRY_DESCRIPTIONS } from "../presets/scenario-keys";
import type { SeedModule } from "../types";
import { addCivilDays } from "@/lib/civil-date";

/** Fatura mais antiga com compra ou parcela, em meses atrás. */
const OLDEST_INVOICE = -7;

export const anaInvoicesModule: SeedModule = {
  name: "ana-invoices",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-credit-cards", "ana-installments"],
  async run(ctx) {
    const { prisma } = ctx;
    const { inMonth, isPast } = ctx.timeline;
    const { nubank, itau } = ctx.get(ANA_WALLETS);
    const { cartaoUltravioleta, cartaoXp, cartaoC6, cartaoInter } = ctx.get(ANA_CREDIT_CARDS);

    const cards = [
      {
        card: cartaoUltravioleta,
        wallet: nubank,
        closingDay: 28,
        dueDay: 5,
        description: ENTRY_DESCRIPTIONS.faturaUltravioleta,
      },
      { card: cartaoXp, wallet: nubank, closingDay: 15, dueDay: 22 },
      { card: cartaoC6, wallet: nubank, closingDay: 10, dueDay: 17 },
      { card: cartaoInter, wallet: itau, closingDay: 5, dueDay: 12 },
    ];

    for (const { card, wallet, closingDay, dueDay, description } of cards) {
      for (let month = OLDEST_INVOICE; month <= 0; month += 1) {
        const dueDate = inMonth(dueDay > closingDay ? month : month + 1, dueDay);
        if (!isPast(dueDate)) continue;
        await payInvoice(prisma, {
          walletId: wallet.id,
          cardId: card.id,
          from: addCivilDays(inMonth(month - 1, closingDay), 1),
          to: inMonth(month, closingDay),
          paidOn: dueDate,
          description: description ?? `Pagamento de Fatura ${card.name}`,
        });
      }
    }
  },
};
