/** Acordos pontuais da Ana e o meio de pagamento sugerido das recorrências dela. */
import { createSettlement, suggestPaymentMethod } from "../factories/agreement.factory";
import { createOneTime } from "../factories/one-time.factory";
import { ANA_AGREEMENTS, ANA_CATEGORIES, ANA_CREDIT_CARDS, ANA_USER, ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const anaOneTimeModule: SeedModule = {
  name: "ana-one-time",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories", "ana-agreements", "ana-credit-cards"],
  async run(ctx) {
    const { prisma } = ctx;
    const { day, inMonth } = ctx.timeline;
    const space = ctx.get(ANA_USER);
    const { nubank, itau } = ctx.get(ANA_WALLETS);
    const { sub } = ctx.get(ANA_CATEGORIES);
    const { cartaoUltravioleta } = ctx.get(ANA_CREDIT_CARDS);
    const { contratoAluguel, contratoUnimed, contratoInternet } = ctx.get(ANA_AGREEMENTS);

    // Recorrência: só a sugestão; o fato de cada ciclo nasce quando ele acontece
    const effectiveFrom = inMonth(-16, 1);
    await suggestPaymentMethod(prisma, { agreementId: contratoAluguel.id, balanceId: nubank.id, effectiveFrom });
    await suggestPaymentMethod(prisma, { agreementId: contratoUnimed.id, balanceId: itau.id, effectiveFrom });
    await suggestPaymentMethod(prisma, { agreementId: contratoInternet.id, balanceId: cartaoUltravioleta.id, effectiveFrom });

    await createOneTime(prisma, space, {
      name: "Conserto do carro",
      amount: 85000,
      dueDate: day(-2),
      // Ainda sem categoria: é pedida ao pagar
      categoryId: null,
    });
    await createOneTime(prisma, space, {
      name: "Vacina do Thor",
      amount: 18000,
      dueDate: day(4),
      categoryId: sub.veterinarioVacinas.id,
      paymentMethodId: nubank.id,
    });
    await createOneTime(prisma, space, {
      name: "Reembolso da viagem a trabalho",
      nature: "RECEIVE",
      amount: 64000,
      dueDate: day(6),
      categoryId: sub.restituicaoReembolsos.id,
      paymentMethodId: nubank.id,
    });

    const party = await createOneTime(prisma, space, {
      name: "Presente de casamento",
      amount: 30000,
      dueDate: day(-5),
      categoryId: sub.comprasHobbies.id,
      isPosted: true,
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: party.id,
      description: "Presente de casamento",
      amount: 30000,
      dueDate: at(day(-5)),
    });
  },
};
