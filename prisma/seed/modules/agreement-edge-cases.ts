/** Estados das telas de recorrência que o cenário da Ana não cobre: frequência, vigência, ajuste e meio de pagamento. */
import { BalanceType, CycleFrequency } from "../../generated/prisma/enums";
import {
  createAccrual,
  createAgreement,
  createSettlement,
  type AgreementInput,
} from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createUser } from "../factories/user.factory";
import { createWallet } from "../factories/wallet.factory";
import {
  AGREEMENT_EDGE_CASE_USER as USER,
  AGREEMENT_EDGE_CASES as CASES,
  RECURRENCE_EMPTY_USER,
} from "../presets/agreement-fixtures.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

const FRIDAY = 5;

export const agreementEdgeCasesModule: SeedModule = {
  name: "agreement-edge-cases",
  profiles: ["dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const { today, day, inMonth, inYear, cardCycle } = ctx.timeline;
    const space = await createUser(prisma, ctx.passwordHash, USER);
    const root = await createCategory(prisma, space, { name: CASES.category.root });
    const category = await createCategory(prisma, space, {
      name: CASES.category.leaf,
      parentId: root.id,
    });
    const wallet = await createWallet(prisma, space, { name: "Conta corrente" });
    const oldWallet = await createWallet(prisma, space, { name: "Conta encerrada" });
    const { closingDay, dueDay } = cardCycle();
    const card = await createCreditCard(prisma, space, {
      name: "Cartão das assinaturas",
      limit: 300000,
      closingDay,
      dueDay,
      startsAt: inMonth(-6, 1),
    });

    const recurrence = (
      name: string,
      amount: number,
      rule: { dueDay: number; dueMonth?: number; frequency?: CycleFrequency; interval?: number },
      extra: Partial<AgreementInput> = {}
    ) => {
      const startsAt = extra.startsAt ?? inMonth(-3, 1);
      return createAgreement(prisma, space, {
        name,
        categoryId: category.id,
        startsAt,
        amount,
        rules: [{ effectiveFrom: startsAt, ...rule }],
        ...extra,
      });
    };

    // Frequências e intervalos
    const { WEEKLY, YEARLY } = CycleFrequency;
    await recurrence("Diarista semanal", 18000, { frequency: WEEKLY, dueDay: FRIDAY });
    await recurrence("Jardineiro quinzenal", 12000, { frequency: WEEKLY, interval: 2, dueDay: FRIDAY });
    await recurrence("Dedetização bimestral", 25000, { interval: 2, dueDay: 10 });
    await recurrence("Anuidade em 29 de fevereiro", 32000, { frequency: YEARLY, dueDay: 29, dueMonth: 2 }, {
      startsAt: inYear(-1, 1, 1),
    });
    await recurrence("Aluguel da vaga no dia 31", 22000, { dueDay: 31 });

    // Vigência
    await recurrence("Assinatura arquivada", 3990, { dueDay: 10 }, { isArchived: true });
    await recurrence("Assinatura desativada", 4990, { dueDay: 12 }, { isActive: false });
    await recurrence("Curso encerrado", 25000, { dueDay: 15 }, {
      startsAt: inMonth(-6, 1),
      endsAt: inMonth(-3, 31),
    });
    await recurrence("Contrato que termina hoje", 9000, { dueDay: Number(today.slice(8)) }, { endsAt: today });
    await recurrence("Contrato que começa hoje", 11000, { dueDay: 20 }, { startsAt: today });
    await recurrence("Contrato que começa no ano que vem", 13000, { dueDay: 10 }, { startsAt: inYear(1, 1, 1) });

    // Valor e prazo já agendados: o ajuste antes dessas datas precisa ser recusado
    await createAgreement(prisma, space, {
      name: "Seguro com reajuste agendado",
      categoryId: category.id,
      startsAt: inMonth(-6, 5),
      amountEntries: [
        { amount: 25000, effectiveAt: inMonth(-6, 5) },
        { amount: 2500, effectiveAt: inMonth(6, 5) },
      ],
      rules: [
        { effectiveFrom: inMonth(-6, 5), dueDay: 5 },
        { effectiveFrom: inMonth(6, 1), dueDay: 25 },
      ],
    });

    // Meio de pagamento (DEC-038): sem nenhum são todas as de cima
    const suggested = (...balanceIds: number[]) => ({
      paymentMethods: balanceIds.map((balanceId, index) => ({
        balanceId,
        effectiveFrom: index === 0 ? undefined : inMonth(-1, 1),
      })),
    });
    await recurrence("Internet paga pela carteira", 9990, { dueDay: 8 }, suggested(wallet.id));
    await recurrence("Streaming pago no cartão", 5590, { dueDay: 18 }, suggested(card.id));
    await recurrence("Academia que trocou de meio", 12990, { dueDay: 7 }, suggested(wallet.id, card.id));
    await recurrence("Revista com carteira arquivada", 2990, { dueDay: 22 }, suggested(oldWallet.id));
    await recurrence("Aluguel recebido na carteira", 150000, { dueDay: 5 }, {
      balanceType: BalanceType.RECEIVABLE,
      ...suggested(wallet.id),
    });
    await prisma.balance.update({ where: { id: oldWallet.id }, data: { removedAt: new Date() } });

    // Ciclos vencidos: um pago, um pago em parte e um sem pagamento
    const amount = 30000;
    const pending = await recurrence("Condomínio com pendências", amount, { dueDay: 10 });
    for (const [index, paid] of [amount, 10000, 0].entries()) {
      const dueDate = at(inMonth(index - 3, 10));
      const line = { commitmentBalanceId: pending.id, dueDate };
      await createAccrual(prisma, {
        ...line,
        categoryBalanceId: category.id,
        description: "Provisão do condomínio",
        amount,
      });
      if (!paid) continue;
      await createSettlement(prisma, {
        ...line,
        walletBalanceId: wallet.id,
        description: "Pagamento do condomínio",
        amount: paid,
      });
    }

    // Valores: o mínimo possível e o maior que as telas precisam comportar, com nome longo
    await recurrence("Taxa simbólica", 1, { dueDay: 1 });
    await recurrence(
      "Financiamento da casa de praia com seguro, vistoria e taxas administrativas do banco",
      987654321,
      { dueDay: Number(day(1).slice(8)) }
    );

    const { filler } = CASES;
    for (let index = 1; index <= filler.count; index += 1) {
      await recurrence(`${filler.prefix} ${String(index).padStart(2, "0")}`, filler.amount, { dueDay: index });
    }

    await createUser(prisma, ctx.passwordHash, RECURRENCE_EMPTY_USER);
  },
};
