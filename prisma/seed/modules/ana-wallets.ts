import { BalanceType, MovementDirection } from "../../generated/prisma/enums";
import { createWallets } from "../factories/wallet.factory";
import { ANA_USER, ANA_WALLETS } from "../keys";
import type { SeedModule } from "../types";

export const anaWalletsModule: SeedModule = {
  name: "ana-wallets",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-user"],
  async run(ctx) {
    const { prisma } = ctx;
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
        createdAt: "2025-01-10T10:00:00Z",
        initialBalance: { amount: 150000, date: "2026-08-01T09:00:00Z" },
      },
      {
        name: "Conta Itaú Uniclass",
        createdAt: "2025-02-15T14:00:00Z",
        initialBalance: { amount: 320000, date: "2026-08-01T09:30:00Z" },
      },
      {
        name: "Reserva de Emergência (Selic)",
        type: BalanceType.RESERVE,
        createdAt: "2025-03-20T11:00:00Z",
        initialBalance: { amount: 1200000, date: "2026-08-01T10:00:00Z" },
      },
      {
        name: "Carteira Física (Dinheiro)",
        createdAt: "2025-06-01T08:00:00Z",
        initialBalance: { amount: 25000, date: "2026-08-05T12:00:00Z" },
      },
      {
        name: "Rico Corretora",
        createdAt: "2026-01-10T16:00:00Z",
      },
      {
        name: "Conta Santander Antiga",
        createdAt: "2024-05-01T08:00:00Z",
        isArchived: true,
        initialBalance: {
          amount: 4500,
          direction: MovementDirection.DEBIT,
          date: "2026-07-10T10:00:00Z",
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
