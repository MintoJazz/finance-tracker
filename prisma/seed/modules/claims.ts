import { MovementDirection, SettlementMode } from "../../generated/prisma/enums";
import {
  acceptClaim,
  createClaimAccounts,
  openChildClaim,
  openRootClaim,
  payClaim,
  receiveClaim,
} from "../factories/claim.factory";
import { createDirectEntry } from "../factories/entry.factory";
import {
  ANA_CATEGORIES,
  ANA_USER,
  ANA_WALLETS,
  BRUNO,
  CARLA,
  DIEGO,
  EDUARDA,
  FAMILY,
} from "../keys";
import { ENTRY_DESCRIPTIONS } from "../presets/scenario-keys";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const claimsModule: SeedModule = {
  name: "claims",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-user", "ana-wallets", "ana-categories", "other-users", "shared-spaces"],
  async run(ctx) {
    console.log("🌳 Semeando árvores de cobrança e rateios inter-contextos (claims)...");
    const { prisma } = ctx;
    const { timeline } = ctx;
    const { inMonth } = timeline;
    /** Instante num dia do mês atual + `offset` meses. */
    const on = (offset: number, dayOfMonth: number, time: string) =>
      at(inMonth(offset, dayOfMonth), time);
    const ana = ctx.get(ANA_USER);
    const anaWallets = ctx.get(ANA_WALLETS);
    const { sub: anaCategories } = ctx.get(ANA_CATEGORIES);
    const bruno = ctx.get(BRUNO);
    const carla = ctx.get(CARLA);
    const diego = ctx.get(DIEGO);
    const eduarda = ctx.get(EDUARDA);
    const family = ctx.get(FAMILY);

    // =========================================================================
    // ÁRVORE 1: BILATERAL SIMPLES (Ana credora -> Diego devedor) - R$ 150,00
    // Todas as pontas apontam para SUBCATEGORIAS (restaurantes)
    // =========================================================================
    await createDirectEntry(prisma, {
      balanceId: anaWallets.nubank.id,
      counterpartBalanceId: anaCategories.restaurantes.id,
      description: "Almoço Compartilhado Restaurante - Conta Diego",
      amount: 15000,
      direction: MovementDirection.DEBIT,
      date: on(-2, 10, "12:30"),
    });

    const claimAnaDiegoAccounts = await createClaimAccounts(prisma, {
      creditorContextId: ana.contextId,
      debtorContextId: diego.space.contextId,
      name: "Cobrança Almoço Diego",
    });

    await openRootClaim(prisma, {
      payableId: claimAnaDiegoAccounts.payable.id,
      receivableId: claimAnaDiegoAccounts.receivable.id,
      anchorCategoryId: anaCategories.restaurantes.id,
      amount: 15000,
      description: ENTRY_DESCRIPTIONS.cobrancaAlmocoDiego,
      date: on(-2, 10, "14:00"),
    });

    await acceptClaim(prisma, {
      payableId: claimAnaDiegoAccounts.payable.id,
      categoryDId: diego.categories.sub.restaurantes.id,
    });

    await payClaim(prisma, {
      walletDId: diego.wallets.bradesco.id,
      payableId: claimAnaDiegoAccounts.payable.id,
      amount: 15000,
      description: "Pagamento Pix Cobrança Almoço (Diego -> Ana)",
      date: on(-2, 12, "15:00"),
    });

    await receiveClaim(prisma, {
      receivableId: claimAnaDiegoAccounts.receivable.id,
      walletCId: anaWallets.nubank.id,
      amount: 15000,
      description: "Recebimento Pix Cobrança Almoço de Diego",
      date: on(-2, 12, "15:05"),
      reliefCategory: {
        categoryId: anaCategories.restaurantes.id,
        amount: 15000,
      },
      onusCategory: {
        categoryId: diego.categories.sub.restaurantes.id,
        amount: 15000,
      },
    });

    // =========================================================================
    // ÁRVORE 2: CASCATA COM REPASSE INTERMEDIÁRIO (Bruno -> Ana -> Carla) - R$ 300,00
    // O RECEIVABLE da Ana (contra Carla) aponta seu parentId para o PAYABLE da Ana (para Bruno)
    // =========================================================================
    await createDirectEntry(prisma, {
      balanceId: bruno.wallets.inter.id,
      counterpartBalanceId: bruno.categories.sub.showsEventos.id,
      description: "Compra Ingressos Festival Música",
      amount: 30000,
      direction: MovementDirection.DEBIT,
      date: on(-2, 15, "10:00"),
    });

    const claimBrunoAnaAccounts = await createClaimAccounts(prisma, {
      creditorContextId: bruno.space.contextId,
      debtorContextId: ana.contextId,
      name: "Cobrança Ingressos Bruno-Ana",
    });

    const claimAnaCarlaAccounts = await createClaimAccounts(prisma, {
      creditorContextId: ana.contextId,
      debtorContextId: carla.space.contextId,
      name: "Repasse Ingressos Ana-Carla",
    });

    await openRootClaim(prisma, {
      payableId: claimBrunoAnaAccounts.payable.id,
      receivableId: claimBrunoAnaAccounts.receivable.id,
      anchorCategoryId: bruno.categories.sub.showsEventos.id,
      amount: 30000,
      description: "Cobrança Ingressos Festival (Bruno -> Ana)",
      date: on(-2, 15, "11:00"),
    });

    // Ana repassa R$ 100,00 para Carla vinculando childReceivable.parentId = claimBrunoAnaAccounts.payable.id
    await openChildClaim(prisma, {
      childPayableId: claimAnaCarlaAccounts.payable.id,
      childReceivableId: claimAnaCarlaAccounts.receivable.id,
      parentPayableId: claimBrunoAnaAccounts.payable.id,
      amount: 10000,
      description: "Repasse Ingresso Festival (Ana -> Carla)",
      date: on(-2, 15, "14:00"),
    });

    await acceptClaim(prisma, {
      payableId: claimAnaCarlaAccounts.payable.id,
      categoryDId: carla.categories.sub.showsEventos.id,
    });

    await payClaim(prisma, {
      walletDId: carla.wallets.santander.id,
      payableId: claimAnaCarlaAccounts.payable.id,
      amount: 10000,
      description: "Pagamento Pix Ingresso Festival (Carla -> Ana)",
      date: on(-2, 16, "10:00"),
    });

    await acceptClaim(prisma, {
      payableId: claimBrunoAnaAccounts.payable.id,
      categoryDId: anaCategories.cinemaShows.id,
    });

    await payClaim(prisma, {
      walletDId: anaWallets.nubank.id,
      payableId: claimBrunoAnaAccounts.payable.id,
      amount: 20000,
      description: "Pagamento Pix Ingressos Festival (Ana -> Bruno)",
      date: on(-2, 17, "09:00"),
    });

    await receiveClaim(prisma, {
      receivableId: claimAnaCarlaAccounts.receivable.id,
      walletCId: anaWallets.nubank.id,
      amount: 10000,
      description: ENTRY_DESCRIPTIONS.recebimentoFestivalCarla,
      date: on(-2, 17, "10:00"),
      reliefCategory: {
        categoryId: bruno.categories.sub.showsEventos.id,
        amount: 10000,
      },
      onusCategory: {
        categoryId: carla.categories.sub.showsEventos.id,
        amount: 10000,
      },
    });

    await receiveClaim(prisma, {
      receivableId: claimBrunoAnaAccounts.receivable.id,
      walletCId: bruno.wallets.inter.id,
      amount: 20000,
      description: "Recebimento Pix Ingressos Festival de Ana",
      date: on(-2, 17, "11:00"),
      reliefCategory: {
        categoryId: bruno.categories.sub.showsEventos.id,
        amount: 20000,
      },
      onusCategory: {
        categoryId: anaCategories.cinemaShows.id,
        amount: 20000,
      },
    });

    // =========================================================================
    // ÁRVORE 3: COBRANÇA PENDENTE DE ACEITE (Ana -> Eduarda) - R$ 50,00
    // =========================================================================
    await createDirectEntry(prisma, {
      balanceId: anaWallets.nubank.id,
      counterpartBalanceId: anaCategories.deliveryPadaria.id,
      description: "Café da Tarde - Conta Eduarda",
      amount: 5000,
      direction: MovementDirection.DEBIT,
      date: at(timeline.day(-1), "16:00"),
    });

    const claimAnaEduardaAccounts = await createClaimAccounts(prisma, {
      creditorContextId: ana.contextId,
      debtorContextId: eduarda.space.contextId,
      name: "Cobrança Café Eduarda",
    });

    await openRootClaim(prisma, {
      payableId: claimAnaEduardaAccounts.payable.id,
      receivableId: claimAnaEduardaAccounts.receivable.id,
      anchorCategoryId: anaCategories.deliveryPadaria.id,
      amount: 5000,
      description: ENTRY_DESCRIPTIONS.cobrancaCafeEduarda,
      date: at(timeline.day(-1), "16:30"),
    });

    // =========================================================================
    // ÁRVORE 4: RATEIO DE GRUPO (1 PAYABLE Original -> 2 RECEIVABLE de Membros)
    // "Casa Ana & Bruno" rateia o Condomínio (R$ 1.450,00) entre Ana (50%) e Bruno (50%).
    // Cada RECEIVABLE do grupo está vinculado ao PAYABLE original (condominioAgreement.id) via parentId!
    // =========================================================================
    const condominioPayableId = family.agreements.condominioAgreement.id;

    // Rateio Membro 1: Casa Ana & Bruno -> Ana (R$ 725,00 - Quitado)
    const rateioCondominioAnaAccounts = await createClaimAccounts(prisma, {
      creditorContextId: family.space.contextId,
      debtorContextId: ana.contextId,
      name: "Rateio Condomínio - Cota Ana",
    });

    await openChildClaim(prisma, {
      childPayableId: rateioCondominioAnaAccounts.payable.id,
      childReceivableId: rateioCondominioAnaAccounts.receivable.id,
      parentPayableId: condominioPayableId,
      amount: 72500,
      description: ENTRY_DESCRIPTIONS.rateioCondominioAna,
      date: on(-1, 2, "09:00"),
    });

    await acceptClaim(prisma, {
      payableId: rateioCondominioAnaAccounts.payable.id,
      categoryDId: anaCategories.condominio.id,
    });

    await payClaim(prisma, {
      walletDId: anaWallets.nubank.id,
      payableId: rateioCondominioAnaAccounts.payable.id,
      amount: 72500,
      description: "Pagamento Cota Condomínio (Ana -> Casa)",
      date: on(-1, 8, "14:00"),
    });

    await receiveClaim(prisma, {
      receivableId: rateioCondominioAnaAccounts.receivable.id,
      walletCId: family.wallets.contaConjunta.id,
      amount: 72500,
      description: "Recebimento Cota Condomínio de Ana (50%)",
      date: on(-1, 8, "14:05"),
      reliefCategory: {
        categoryId: family.categories.sub.condominio.id,
        amount: 72500,
      },
      onusCategory: {
        categoryId: anaCategories.condominio.id,
        amount: 72500,
      },
    });

    // Rateio Membro 2: Casa Ana & Bruno -> Bruno (R$ 725,00 - Aceito mas Ainda em Aberto)
    const rateioCondominioBrunoAccounts = await createClaimAccounts(prisma, {
      creditorContextId: family.space.contextId,
      debtorContextId: bruno.space.contextId,
      name: "Rateio Condomínio - Cota Bruno",
    });

    await openChildClaim(prisma, {
      childPayableId: rateioCondominioBrunoAccounts.payable.id,
      childReceivableId: rateioCondominioBrunoAccounts.receivable.id,
      parentPayableId: condominioPayableId,
      amount: 72500,
      description: "Rateio Condomínio (Casa -> Bruno 50%)",
      date: on(-1, 2, "09:05"),
    });

    await acceptClaim(prisma, {
      payableId: rateioCondominioBrunoAccounts.payable.id,
      categoryDId: bruno.categories.sub.condominio.id,
    });

    // =========================================================================
    // ÁRVORE 5 (Caso de Borda): COBRANÇA BILATERAL COM PAGAMENTO PARCIAL
    // Bruno cobra Ana R$ 120,00 de Churrasco; Ana paga R$ 50,00 e resta R$ 70,00 em aberto.
    // =========================================================================
    const claimChurrascoBrunoAna = await createClaimAccounts(prisma, {
      creditorContextId: bruno.space.contextId,
      debtorContextId: ana.contextId,
      name: "Rateio Churrasco Fim de Semana",
    });

    await openRootClaim(prisma, {
      payableId: claimChurrascoBrunoAna.payable.id,
      receivableId: claimChurrascoBrunoAna.receivable.id,
      anchorCategoryId: bruno.categories.sub.supermercado.id,
      amount: 12000,
      description: "Cobrança Churrasco (Bruno -> Ana)",
      settlementMode: SettlementMode.AUTO,
      date: at(timeline.day(-3)),
    });

    await acceptClaim(prisma, {
      payableId: claimChurrascoBrunoAna.payable.id,
      categoryDId: anaCategories.restaurantes.id,
    });

    await payClaim(prisma, {
      walletDId: anaWallets.nubank.id,
      payableId: claimChurrascoBrunoAna.payable.id,
      amount: 5000,
      description: "Pagamento Parcial Pix Churrasco (Ana -> Bruno)",
      date: at(timeline.day(-2), "18:00"),
    });

    await receiveClaim(prisma, {
      receivableId: claimChurrascoBrunoAna.receivable.id,
      walletCId: bruno.wallets.inter.id,
      amount: 5000,
      description: "Recebimento Parcial Pix Churrasco de Ana",
      date: at(timeline.day(-2), "18:05"),
      reliefCategory: {
        categoryId: bruno.categories.sub.supermercado.id,
        amount: 5000,
      },
      onusCategory: {
        categoryId: anaCategories.restaurantes.id,
        amount: 5000,
      },
    });
  },
};
