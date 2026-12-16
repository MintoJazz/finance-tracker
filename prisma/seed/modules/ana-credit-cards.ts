import { MovementDirection } from "../../generated/prisma/enums";
import { createSettlement } from "../factories/agreement.factory";
import { createCreditCards } from "../factories/credit-card.factory";
import { createDirectEntry, createSplitEntry, reverseEntry } from "../factories/entry.factory";
import { ANA_CATEGORIES, ANA_CREDIT_CARDS, ANA_USER, ANA_WALLETS } from "../keys";
import { ENTRY_DESCRIPTIONS } from "../presets/scenario-keys";
import type { SeedModule } from "../types";

export const anaCreditCardsModule: SeedModule = {
  name: "ana-credit-cards",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-categories", "ana-wallets"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = ctx.get(ANA_USER);
    const { nubank } = ctx.get(ANA_WALLETS);
    const { sub: subCategories } = ctx.get(ANA_CATEGORIES);

    // =========================================================================
    // 6. CARTÕES DE CRÉDITO (Com regras versionadas e casos de borda de virada de ano)
    // =========================================================================
    const [cartaoUltravioleta, cartaoItau, cartaoXp, cartaoC6, cartaoInter] = await createCreditCards(prisma, space, [
      {
        name: "Nubank Ultravioleta Mastercard Black",
        limit: 3500000,
        limitEntries: [
          { amount: 2000000, effectiveAt: "2025-01-01", reason: "Limite Inicial Aprovado" },
          { amount: 1500000, effectiveAt: "2026-04-01", reason: "Aumento Automático de Limite" },
        ],
        startsAt: "2025-01-01",
        closingDay: 25, // Regra antiga (PAST)
        dueDay: 1,
        extraRules: [
          { effectiveFrom: "2026-04-01", closingDay: 28, dueDay: 5 },  // Regra anterior
          { effectiveFrom: "2026-11-01", closingDay: 3, dueDay: 10 },  // Regra atual em Nov/2026
        ],
        initialExpenses: [
          // Caso de Borda: Compra em Dez/2025 após o fechamento (dia 25) -> Cai na fatura de Janeiro/2026
          {
            description: "Ceia de Ano Novo & Espumantes (Virada de Ano)",
            amount: 42000,
            date: "2025-12-29T18:00:00Z",
            categoryId: subCategories.supermercado.id,
          },
          // Ciclo Julho/Agosto (29/07 a 28/08) - 13 despesas para garantir paginação (pageSize=10)
          { description: "Café Especial Torra Clara", amount: 2800, date: "2026-07-29T09:00:00Z", categoryId: subCategories.deliveryPadaria.id },
          { description: "Farmácia Panvel - Protetor Solar", amount: 7990, date: "2026-07-30T14:20:00Z", categoryId: subCategories.farmacia.id },
          { description: "Uber - Reunião Externa", amount: 2450, date: "2026-08-01T10:15:00Z", categoryId: subCategories.uberTransporte.id },
          { description: "Livraria Cultura - Livro Clean Code", amount: 8900, date: "2026-08-03T16:30:00Z", categoryId: subCategories.livrosTecnicos.id },
          { description: "Cinema Kinoplex - Ingresso IMAX", amount: 6500, date: "2026-08-05T20:00:00Z", categoryId: subCategories.cinemaShows.id },
          { description: "Almoço Executivo Bistrô", amount: 5400, date: "2026-08-07T12:45:00Z", categoryId: subCategories.restaurantes.id },
          { description: "Posto Shell - Abastecimento", amount: 22000, date: "2026-08-10T17:10:00Z", categoryId: subCategories.combustivel.id },
          { description: "Ração Royal Canin Golden Retriever", amount: 31000, date: "2026-08-12T11:00:00Z", categoryId: subCategories.racaoPetshop.id },
          { description: "Assinatura Spotify Família", amount: 3490, date: "2026-08-15T08:00:00Z", categoryId: subCategories.streamingApps.id },
          { description: "iFood - Pizza Artesanal", amount: 8900, date: "2026-08-18T21:30:00Z", categoryId: subCategories.deliveryPadaria.id },
          { description: "Drogaria São Paulo - Vitaminas", amount: 4500, date: "2026-08-20T15:40:00Z", categoryId: subCategories.farmacia.id },
          { description: "Estacionamento Shopping", amount: 1800, date: "2026-08-22T19:00:00Z", categoryId: subCategories.estacionamentoPedagio.id },
          { description: "Padaria Artesanal Pão & Prosa", amount: 3250, date: "2026-08-25T08:30:00Z", categoryId: subCategories.deliveryPadaria.id },
          // Ciclo Agosto/Setembro (29/08 a 28/09)
          { description: "Supermercado Pão de Açúcar (Agosto)", amount: 135000, date: "2026-08-30T19:45:00Z", categoryId: subCategories.supermercado.id },
          { description: "Posto Ipiranga - Gasolina Aditivada", amount: 19500, date: "2026-09-04T16:45:00Z", categoryId: subCategories.combustivel.id },
          { description: "Uber Viagens - Deslocamento Reunião", amount: 3890, date: "2026-09-05T09:15:00Z", categoryId: subCategories.uberTransporte.id },
          { description: "Restaurante Coco Bambu - Jantar Família", amount: 24500, date: "2026-09-12T20:30:00Z", categoryId: subCategories.restaurantes.id },
          { description: "Droga Raia - Medicamentos & Vitaminas", amount: 6480, date: "2026-09-18T11:20:00Z", categoryId: subCategories.farmacia.id },
          { description: "Amazon Prime - Livros Técnicos", amount: 28900, date: "2026-09-22T14:10:00Z", categoryId: subCategories.comprasHobbies.id },
          // Ciclo Setembro/Outubro (29/09 a 28/10)
          { description: "Supermercado Pão de Açúcar (Setembro)", amount: 142580, date: "2026-09-30T19:45:00Z", categoryId: subCategories.supermercado.id },
          { description: "Amazon Prime - Kindle E-books", amount: 12900, date: "2026-10-02T14:10:00Z", categoryId: subCategories.comprasHobbies.id },
          { description: "Droga Raia - Protetor Solar & Dermocosméticos", amount: 8480, date: "2026-10-03T11:20:00Z", categoryId: subCategories.farmacia.id },
          { description: "Posto Ipiranga - Abastecimento Outubro", amount: 21500, date: "2026-10-04T16:45:00Z", categoryId: subCategories.combustivel.id },
        ],
      },
      {
        name: "Itaú Personnalité Mastercard Black",
        limit: 4000000,
        closingDay: 20,
        dueDay: 28,
        initialExpenses: [
          { description: "Passagens Aéreas LATAM", amount: 221500, date: "2026-09-28T10:15:00Z", categoryId: subCategories.viagensPassagens.id },
        ],
      },
      {
        name: "XP Visa Infinite",
        limit: 5000000,
        closingDay: 15,
        dueDay: 22,
        initialExpenses: [
          { description: "Seguro Auto Anual (Parcela 1)", amount: 89300, date: "2026-09-25T14:20:00Z", categoryId: subCategories.ipvaSeguroAuto.id },
        ],
      },
      {
        name: "C6 Carbon Mastercard Black",
        limit: 2500000,
        closingDay: 10,
        dueDay: 17,
        initialExpenses: [
          { description: "Jantar Restaurante", amount: 32050, date: "2026-09-27T18:00:00Z", categoryId: subCategories.restaurantes.id },
        ],
      },
      {
        name: "Inter Mastercard Black",
        limit: 3000000,
        closingDay: 5,
        dueDay: 12,
      },
      {
        name: "Nubank Gold Antigo",
        limit: 800000,
        closingDay: 28,
        dueDay: 5,
        endsAt: "2026-06-30",
        isArchived: true,
      },
    ]);

    // Despesa no cartão com múltiplas subcategorias (Split de cartão -> kind: multiple)
    await createSplitEntry(prisma, {
      balanceId: cartaoUltravioleta.id,
      splits: [
        { categoryId: subCategories.supermercado.id, amount: 9500 },
        { categoryId: subCategories.cinemaShows.id, amount: 6500 },
      ],
      description: ENTRY_DESCRIPTIONS.splitCartao,
      direction: MovementDirection.DEBIT,
      date: "2026-08-16T18:00:00Z",
    });

    // Despesa no cartão com estorno subsequente (REVERSAL de cartão)
    const compraCartaoEstornada = await createDirectEntry(prisma, {
      balanceId: cartaoUltravioleta.id,
      counterpartBalanceId: subCategories.cinemaShows.id,
      description: "Ingresso Show Internacional - Lote Promocional",
      amount: 32000,
      direction: MovementDirection.DEBIT,
      date: "2026-08-20T14:00:00Z",
    });
    await reverseEntry(prisma, {
      originalEntryId: compraCartaoEstornada.id,
      balanceId: cartaoUltravioleta.id,
      counterpartBalanceId: subCategories.cinemaShows.id,
      description: ENTRY_DESCRIPTIONS.estornoIngresso,
      amount: 32000,
      originalDirection: MovementDirection.DEBIT,
      date: "2026-08-21T10:00:00Z",
    });

    // Pagamentos de Fatura (SETTLEMENT de saldo CREDIT -> kind: credit-settlement)
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: cartaoUltravioleta.id,
      description: ENTRY_DESCRIPTIONS.faturaAgosto,
      amount: 115000,
      dueDate: "2026-09-05T10:00:00Z",
      competanceDate: "2026-08-28T00:00:00Z",
    });

    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: cartaoUltravioleta.id,
      description: "Pagamento de Fatura Nubank Ultravioleta (Setembro)",
      amount: 218270,
      dueDate: "2026-10-05T11:30:00Z",
      competanceDate: "2026-09-28T00:00:00Z",
    });

    ctx.set(ANA_CREDIT_CARDS, {
      cartaoUltravioleta,
      cartaoItau,
      cartaoXp,
      cartaoC6,
      cartaoInter,
    });
  },
};
