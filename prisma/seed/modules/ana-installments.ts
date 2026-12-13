import { BalanceType } from "../../generated/prisma/enums";
import { createAccrual, createAgreement, createSettlement } from "../factories/agreement.factory";
import { createTransfer } from "../factories/entry.factory";
import { ANA_CATEGORIES, ANA_CREDIT_CARDS, ANA_USER, ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";

export const anaInstallmentsModule: SeedModule = {
  name: "ana-installments",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories", "ana-credit-cards"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = ctx.get(ANA_USER);
    const { nubank } = ctx.get(ANA_WALLETS);
    const { sub: subCategories } = ctx.get(ANA_CATEGORIES);
    const { cartaoUltravioleta } = ctx.get(ANA_CREDIT_CARDS);

    // =========================================================================
    // 7. PARCELAMENTOS (obrigação com Agreement finito; sem FK no Entry)
    //    Parcela = ACCRUAL (INSTALLMENT -v / CATEGORY +v). Em fatura, a dívida da parcela passa ao cartão
    //    por um TRANSFER (INSTALLMENT +v / CREDIT -v); no mês a mês a quitação é um SETTLEMENT de carteira.
    // =========================================================================
    const parcelaDate = (firstIso: string, k: number) => {
      const d = new Date(firstIso);
      d.setUTCMonth(d.getUTCMonth() + k);
      return d.toISOString();
    };

    // Em fatura: 4x de R$ 250,00 no cartão Ultravioleta (regra vigente: fecha dia 3, vence dia 10)
    const notebookParcelas = [25000, 25000, 25000, 25000];
    const parcelamentoNotebook = await createAgreement(prisma, space, {
      name: "Notebook Dell XPS (4x na fatura)",
      balanceType: BalanceType.INSTALLMENT,
      categoryId: subCategories.comprasHobbies.id,
      startsAt: "2026-12-10",
      endsAt: "2027-03-10",
      rules: [{ effectiveFrom: "2026-12-10", dueDay: 10 }],
      amountEntries: [{ amount: 25000, effectiveAt: "2026-12-10", reason: "Valor da parcela" }],
    });
    for (const [k, amount] of notebookParcelas.entries()) {
      const date = parcelaDate("2026-12-10T12:00:00Z", k);
      const description = `Notebook Dell XPS (${k + 1}/${notebookParcelas.length})`;
      await createAccrual(prisma, {
        commitmentBalanceId: parcelamentoNotebook.id,
        categoryBalanceId: subCategories.comprasHobbies.id,
        description,
        amount,
        dueDate: date,
      });
      await createTransfer(prisma, {
        fromBalanceId: cartaoUltravioleta.id,
        toBalanceId: parcelamentoNotebook.id,
        description,
        amount,
        date,
      });
    }

    // Mês a mês: curso em 3x de R$ 400,00 pagos pela carteira (a 1ª parcela já foi paga)
    const cursoParcelas = [40000, 40000, 40000];
    const parcelamentoCurso = await createAgreement(prisma, space, {
      name: "Curso de Inglês (3x mês a mês)",
      balanceType: BalanceType.INSTALLMENT,
      categoryId: subCategories.cursosIdiomas.id,
      startsAt: "2026-11-20",
      endsAt: "2027-01-20",
      rules: [{ effectiveFrom: "2026-11-20", dueDay: 20 }],
      amountEntries: [{ amount: 40000, effectiveAt: "2026-11-20", reason: "Valor da parcela" }],
    });
    for (const [k, amount] of cursoParcelas.entries()) {
      await createAccrual(prisma, {
        commitmentBalanceId: parcelamentoCurso.id,
        categoryBalanceId: subCategories.cursosIdiomas.id,
        description: `Curso de Inglês (${k + 1}/${cursoParcelas.length})`,
        amount,
        dueDate: parcelaDate("2026-11-20T12:00:00Z", k),
      });
    }
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: parcelamentoCurso.id,
      description: "Pagamento Curso de Inglês (1/3)",
      amount: 40000,
      dueDate: "2026-11-20T12:00:00Z",
      competanceDate: "2026-11-20T12:00:00Z",
    });
  },
};
