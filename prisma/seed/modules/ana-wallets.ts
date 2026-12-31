import { BalanceType, MovementDirection } from "../../generated/prisma/enums";
import { createWallets } from "../factories/wallet.factory";
import { ANA_USER, ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const anaWalletsModule: SeedModule = {
  name: "ana-wallets",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-user"],
  async run(ctx) {
    const { prisma } = ctx;
    const { timeline } = ctx;
    const { inMonth } = timeline;
    /** Instante num dia do mês atual + `offset` meses. */
    const on = (offset: number, dayOfMonth: number, time: string) =>
      at(inMonth(offset, dayOfMonth), time);
    const space = ctx.get(ANA_USER);

    // =========================================================================
    // 1. CARTEIRAS (6 carteiras cobrindo todos os cenários de UI)
    // =========================================================================
    const [
      nubank,          // Carteira Principal
      itau,            // Conta Secundária
      reservaSelic,    // Reserva / Investimentos (RESERVE)
      carteiraFisica,  // Dinheiro em espécie
      ricoCorretora,   // Carteira Vazia (R$ 0,00 -> Empty State)
      santanderAntigo, // Carteira Arquivada e com saldo negativo
    ] = await createWallets(prisma, space, [
      {
        name: "Conta Nubank",
        createdAt: on(-21, 10, "10:00"),
        initialBalance: { amount: 150000, date: on(-8, 1, "09:00") },
      },
      {
        name: "Conta Itaú Uniclass",
        createdAt: on(-20, 15, "14:00"),
        initialBalance: { amount: 320000, date: on(-8, 1, "09:30") },
      },
      {
        name: "Reserva de Emergência (Selic)",
        type: BalanceType.RESERVE,
        createdAt: on(-19, 20, "11:00"),
        initialBalance: { amount: 1200000, date: on(-8, 1, "10:00") },
      },
      {
        name: "Carteira Física (Dinheiro)",
        createdAt: on(-16, 1, "08:00"),
        initialBalance: { amount: 25000, date: on(-2, 5, "12:00") },
      },
      {
        name: "Rico Corretora",
        createdAt: on(-9, 10, "16:00"),
      },
      {
        name: "Conta Santander Antiga",
        createdAt: on(-29, 1, "08:00"),
        initialBalance: {
          amount: 4500,
          direction: MovementDirection.DEBIT,
          date: on(-3, 10, "10:00"),
        },
      },
    ]);

    ctx.set(ANA_WALLETS, {
      nubank,
      itau,
      reservaSelic,
      carteiraFisica,
      ricoCorretora,
      santanderAntigo,
    });
  },
};
