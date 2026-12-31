import { MovementDirection } from "../../generated/prisma/enums";
import { createCreditCards } from "../factories/credit-card.factory";
import { createDirectEntry, createSplitEntry, reverseEntry } from "../factories/entry.factory";
import { ANA_CATEGORIES, ANA_CREDIT_CARDS, ANA_USER } from "../keys";
import { ENTRY_DESCRIPTIONS } from "../presets/scenario-keys";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const anaCreditCardsModule: SeedModule = {
  name: "ana-credit-cards",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-categories"],
  async run(ctx) {
    const { prisma } = ctx;
    const { timeline } = ctx;
    const { inMonth } = timeline;
    /** Instante num dia do mês atual + `offset` meses. */
    const on = (offset: number, dayOfMonth: number, time: string) =>
      at(inMonth(offset, dayOfMonth), time);
    const space = ctx.get(ANA_USER);
    const { sub: subCategories } = ctx.get(ANA_CATEGORIES);

    // =========================================================================
    // 6. CARTÕES DE CRÉDITO (com regras versionadas)
    // As faturas são pagas em `ana-invoices`, depois das parcelas.
    // =========================================================================
    const [cartaoUltravioleta, cartaoItau, cartaoXp, cartaoC6, cartaoInter] = await createCreditCards(prisma, space, [
      {
        name: "Nubank Ultravioleta Mastercard Black",
        limit: 3500000,
        limitEntries: [
          { amount: 2000000, effectiveAt: inMonth(-21, 1), reason: "Limite Inicial Aprovado" },
          { amount: 1500000, effectiveAt: inMonth(-6, 1), reason: "Aumento Automático de Limite" },
        ],
        startsAt: inMonth(-21, 1),
        closingDay: 25, // Regra antiga (PAST)
        dueDay: 1,
        extraRules: [
          { effectiveFrom: inMonth(-6, 1), closingDay: 28, dueDay: 5 },  // Regra atual
          { effectiveFrom: inMonth(1, 1), closingDay: 3, dueDay: 10 },  // Regra agendada para o mês que vem
        ],
        initialExpenses: [
          // Fatura de dois meses atrás - 13 despesas para garantir paginação (pageSize=10)
          { description: "Café Especial Torra Clara", amount: 2800, date: on(-3, 29, "09:00"), categoryId: subCategories.deliveryPadaria.id },
          { description: "Farmácia Panvel - Protetor Solar", amount: 7990, date: on(-3, 30, "14:20"), categoryId: subCategories.farmacia.id },
          { description: "Uber - Reunião Externa", amount: 2450, date: on(-2, 1, "10:15"), categoryId: subCategories.uberTransporte.id },
          { description: "Livraria Cultura - Livro Clean Code", amount: 8900, date: on(-2, 3, "16:30"), categoryId: subCategories.livrosTecnicos.id },
          { description: "Cinema Kinoplex - Ingresso IMAX", amount: 6500, date: on(-2, 5, "20:00"), categoryId: subCategories.cinemaShows.id },
          { description: "Almoço Executivo Bistrô", amount: 5400, date: on(-2, 7, "12:45"), categoryId: subCategories.restaurantes.id },
          { description: "Posto Shell - Abastecimento", amount: 22000, date: on(-2, 10, "17:10"), categoryId: subCategories.combustivel.id },
          { description: "Ração Royal Canin Golden Retriever", amount: 31000, date: on(-2, 12, "11:00"), categoryId: subCategories.racaoPetshop.id },
          { description: "Assinatura Spotify Família", amount: 3490, date: on(-2, 15, "08:00"), categoryId: subCategories.streamingApps.id },
          { description: "iFood - Pizza Artesanal", amount: 8900, date: on(-2, 18, "21:30"), categoryId: subCategories.deliveryPadaria.id },
          { description: "Drogaria São Paulo - Vitaminas", amount: 4500, date: on(-2, 20, "15:40"), categoryId: subCategories.farmacia.id },
          { description: "Estacionamento Shopping", amount: 1800, date: on(-2, 22, "19:00"), categoryId: subCategories.estacionamentoPedagio.id },
          { description: "Padaria Artesanal Pão & Prosa", amount: 3250, date: on(-2, 25, "08:30"), categoryId: subCategories.deliveryPadaria.id },
          // Fatura do mês passado
          { description: "Supermercado Pão de Açúcar", amount: 135000, date: on(-2, 30, "19:45"), categoryId: subCategories.supermercado.id },
          { description: "Posto Ipiranga - Gasolina Aditivada", amount: 19500, date: on(-1, 4, "16:45"), categoryId: subCategories.combustivel.id },
          { description: "Uber Viagens - Deslocamento Reunião", amount: 3890, date: on(-1, 5, "09:15"), categoryId: subCategories.uberTransporte.id },
          { description: "Restaurante Coco Bambu - Jantar Família", amount: 24500, date: on(-1, 12, "20:30"), categoryId: subCategories.restaurantes.id },
          { description: "Droga Raia - Medicamentos & Vitaminas", amount: 6480, date: on(-1, 18, "11:20"), categoryId: subCategories.farmacia.id },
          { description: "Amazon Prime - Livros Técnicos", amount: 28900, date: on(-1, 22, "14:10"), categoryId: subCategories.comprasHobbies.id },
          // Últimos dias
          { description: "Supermercado Pão de Açúcar", amount: 142580, date: on(-1, 30, "19:45"), categoryId: subCategories.supermercado.id },
          { description: "Amazon Prime - Kindle E-books", amount: 12900, date: at(timeline.day(-3), "14:10"), categoryId: subCategories.comprasHobbies.id },
          { description: "Droga Raia - Protetor Solar & Dermocosméticos", amount: 8480, date: at(timeline.day(-2), "11:20"), categoryId: subCategories.farmacia.id },
          { description: "Posto Ipiranga - Abastecimento", amount: 21500, date: at(timeline.day(0), "16:45"), categoryId: subCategories.combustivel.id },
        ],
      },
      {
        name: "Itaú Personnalité Mastercard Black",
        limit: 4000000,
        startsAt: inMonth(-9, 1),
        closingDay: 20,
        dueDay: 28,
        initialExpenses: [
          { description: "Passagens Aéreas LATAM", amount: 221500, date: on(-1, 28, "10:15"), categoryId: subCategories.viagensPassagens.id },
        ],
      },
      {
        name: "XP Visa Infinite",
        limit: 5000000,
        startsAt: inMonth(-9, 1),
        closingDay: 15,
        dueDay: 22,
        initialExpenses: [
          { description: "Seguro Auto Anual (Parcela 1)", amount: 89300, date: on(-1, 25, "14:20"), categoryId: subCategories.ipvaSeguroAuto.id },
        ],
      },
      {
        name: "C6 Carbon Mastercard Black",
        limit: 2500000,
        startsAt: inMonth(-9, 1),
        closingDay: 10,
        dueDay: 17,
        initialExpenses: [
          { description: "Jantar Restaurante", amount: 32050, date: on(-1, 27, "18:00"), categoryId: subCategories.restaurantes.id },
        ],
      },
      {
        name: "Inter Mastercard Black",
        limit: 3000000,
        startsAt: inMonth(-9, 1),
        closingDay: 5,
        dueDay: 12,
      },
      {
        name: "Nubank Gold Antigo",
        limit: 800000,
        startsAt: inMonth(-9, 1),
        closingDay: 28,
        dueDay: 5,
        endsAt: inMonth(-4, 30),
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
      date: on(-2, 16, "18:00"),
    });

    // Despesa no cartão com estorno subsequente (REVERSAL de cartão)
    const compraCartaoEstornada = await createDirectEntry(prisma, {
      balanceId: cartaoUltravioleta.id,
      counterpartBalanceId: subCategories.cinemaShows.id,
      description: "Ingresso Show Internacional - Lote Promocional",
      amount: 32000,
      direction: MovementDirection.DEBIT,
      date: on(-2, 20, "14:00"),
    });
    await reverseEntry(prisma, {
      originalEntryId: compraCartaoEstornada.id,
      balanceId: cartaoUltravioleta.id,
      counterpartBalanceId: subCategories.cinemaShows.id,
      description: ENTRY_DESCRIPTIONS.estornoIngresso,
      amount: 32000,
      originalDirection: MovementDirection.DEBIT,
      date: on(-2, 21, "10:00"),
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
