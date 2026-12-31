import { EntryType, MovementDirection } from "../../generated/prisma/enums";
import { createAccrual, createSettlement } from "../factories/agreement.factory";
import {
  createDirectEntry,
  createSplitEntry,
  createTransfer,
  reverseEntry,
} from "../factories/entry.factory";
import { ANA_AGREEMENTS, ANA_CATEGORIES, ANA_WALLETS } from "../keys";
import { ENTRY_DESCRIPTIONS } from "../presets/scenario-keys";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const anaTransactionsModule: SeedModule = {
  name: "ana-transactions",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories", "ana-agreements"],
  async run(ctx) {
    const { prisma } = ctx;
    const { timeline } = ctx;
    const { inMonth } = timeline;
    /** Instante num dia do mês atual + `offset` meses. */
    const on = (offset: number, dayOfMonth: number, time: string) =>
      at(inMonth(offset, dayOfMonth), time);
    const { nubank, itau, reservaSelic, carteiraFisica } = ctx.get(ANA_WALLETS);
    const { sub: subCategories } = ctx.get(ANA_CATEGORIES);
    const {
      contratoAluguel,
      contratoEnergia,
      contratoInternet,
      contratoUnimed,
      contratoCondominio,
      contratoAcademia,
      contratoAguaCorsan,
      contratoGeekBoxDia31,
    } = ctx.get(ANA_AGREEMENTS);

    // =========================================================================
    // 4. TRANSAÇÕES E CICLOS DE OBRIGAÇÕES (dois meses atrás até hoje + casos de borda)
    // =========================================================================

    // Caso de Borda: Compra histórica em subcategoria hoje arquivada
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.jogosArquivada.id,
      description: "Steam Summer Sale - Baldur's Gate 3 (Subcategoria Arquivada)",
      amount: 19990,
      direction: MovementDirection.DEBIT,
      date: on(-3, 20, "18:00"),
    });

    // Cenários de teste de carteira para subcategorias especiais (Split -> multiple, Fallbacks)
    await createSplitEntry(prisma, {
      balanceId: nubank.id,
      splits: [
        { categoryId: subCategories.supermercado.id, amount: 8000 },
        { categoryId: subCategories.racaoPetshop.id, amount: 4500 },
      ],
      description: ENTRY_DESCRIPTIONS.splitCarteira,
      direction: MovementDirection.DEBIT,
      date: on(-2, 2, "14:30"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.veterinarioVacinas.id,
      description: "Consulta Veterinária - Vacinação (Sem Appearance)",
      amount: 18000,
      direction: MovementDirection.DEBIT,
      date: on(-2, 3, "11:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.cursosIdiomas.id,
      description: "Curso Online de TypeScript Avançado (Ícone Inválido)",
      amount: 25000,
      direction: MovementDirection.DEBIT,
      date: on(-2, 4, "16:15"),
    });

    // Ciclo Academia: dois ACCRUAL com subcategorias diferentes na mesma competência + SETTLEMENT -> multiple
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAcademia.id,
      categoryBalanceId: subCategories.academiaFitness.id,
      description: "Mensalidade Academia (Provisão Inicial - Saúde)",
      amount: 9990,
      dueDate: on(-2, 15, "08:00"),
      competanceDate: on(-2, 15, "00:00"),
    });
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAcademia.id,
      categoryBalanceId: subCategories.cinemaShows.id,
      description: "Evento Aulão Especial (Provisão Adicional - Lazer)",
      amount: 5000,
      dueDate: on(-2, 15, "08:00"),
      competanceDate: on(-2, 15, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAcademia.id,
      description: ENTRY_DESCRIPTIONS.academiaComAulao,
      amount: 14990,
      dueDate: on(-2, 15, "10:00"),
      competanceDate: on(-2, 15, "00:00"),
    });

    // --- DOIS MESES ATRÁS ---
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.salarioClt.id,
      description: ENTRY_DESCRIPTIONS.salario,
      amount: 850000,
      direction: MovementDirection.CREDIT,
      type: EntryType.DIRECT,
      date: on(-2, 5, "10:00"),
    });

    // Ciclo Aluguel: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: ENTRY_DESCRIPTIONS.provisaoAluguel,
      amount: 280000,
      dueDate: on(-2, 5, "08:00"),
      competanceDate: on(-2, 5, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAluguel.id,
      description: ENTRY_DESCRIPTIONS.aluguel,
      amount: 280000,
      dueDate: on(-2, 6, "14:20"),
      competanceDate: on(-2, 5, "00:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.supermercado.id,
      description: "Supermercado Carrefour - Compra Mensal",
      amount: 64250,
      direction: MovementDirection.DEBIT,
      date: on(-2, 8, "18:30"),
    });

    // Ciclo Energia: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoEnergia.id,
      categoryBalanceId: subCategories.energiaGas.id,
      description: "Fatura Energia CEEE",
      amount: 18940,
      dueDate: on(-2, 10, "08:00"),
      competanceDate: on(-2, 3, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoEnergia.id,
      description: "Conta de Energia CEEE Equatorial",
      amount: 18940,
      dueDate: on(-2, 10, "11:15"),
      competanceDate: on(-2, 3, "00:00"),
    });

    // Ciclo Internet: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoInternet.id,
      categoryBalanceId: subCategories.internetFibra.id,
      description: "Fatura Internet Fibra",
      amount: 12990,
      dueDate: on(-2, 12, "08:00"),
      competanceDate: on(-2, 5, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoInternet.id,
      description: "Internet Fibra 600Mb",
      amount: 12990,
      dueDate: on(-2, 12, "09:00"),
      competanceDate: on(-2, 5, "00:00"),
    });

    await createTransfer(prisma, {
      fromBalanceId: nubank.id,
      toBalanceId: reservaSelic.id,
      description: "Aporte Mensal Reserva de Emergência",
      amount: 150000,
      date: on(-2, 15, "15:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.cinemaShows.id,
      description: "Cinema Cinemark + Pipoca",
      amount: 9400,
      direction: MovementDirection.DEBIT,
      date: on(-2, 18, "20:30"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.combustivel.id,
      description: "Posto Ipiranga - Abastecimento Completo",
      amount: 24500,
      direction: MovementDirection.DEBIT,
      date: on(-2, 21, "17:45"),
    });

    const cobrancaDuplicadaAgo = await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.streamingApps.id,
      description: "Cobrança Duplicada - Apple Services",
      amount: 4990,
      direction: MovementDirection.DEBIT,
      date: on(-2, 24, "13:10"),
    });
    await reverseEntry(prisma, {
      originalEntryId: cobrancaDuplicadaAgo.id,
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.streamingApps.id,
      description: "Estorno Cobrança Duplicada - Apple Services",
      amount: 4990,
      originalDirection: MovementDirection.DEBIT,
      date: on(-2, 25, "10:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.deliveryPadaria.id,
      description: "iFood - Sushi Delivery",
      amount: 13800,
      direction: MovementDirection.DEBIT,
      date: on(-2, 28, "21:15"),
    });

    // --- MÊS PASSADO ---
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.dividendosRendimentos.id,
      description: "Dividendos FIIs (MXRF11 e HGLG11)",
      amount: 16450,
      direction: MovementDirection.CREDIT,
      date: on(-1, 2, "11:30"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.salarioClt.id,
      description: ENTRY_DESCRIPTIONS.salario,
      amount: 850000,
      direction: MovementDirection.CREDIT,
      date: on(-1, 4, "10:00"),
    });

    // Ciclo Aluguel: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: ENTRY_DESCRIPTIONS.provisaoAluguel,
      amount: 280000,
      dueDate: on(-1, 5, "08:00"),
      competanceDate: on(-1, 5, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAluguel.id,
      description: ENTRY_DESCRIPTIONS.aluguel,
      amount: 280000,
      dueDate: on(-1, 5, "14:00"),
      competanceDate: on(-1, 5, "00:00"),
    });

    // Ciclo Energia: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoEnergia.id,
      categoryBalanceId: subCategories.energiaGas.id,
      description: "Fatura Energia CEEE",
      amount: 21500,
      dueDate: on(-1, 10, "08:00"),
      competanceDate: on(-1, 3, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoEnergia.id,
      description: "Conta de Energia CEEE Equatorial",
      amount: 21500,
      dueDate: on(-1, 10, "10:30"),
      competanceDate: on(-1, 3, "00:00"),
    });

    // Ciclo Unimed (Pago pelo Itaú)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoUnimed.id,
      categoryBalanceId: subCategories.planoSaude.id,
      description: "Mensalidade Unimed",
      amount: 68000,
      dueDate: on(-1, 10, "08:00"),
      competanceDate: on(-1, 1, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: itau.id,
      commitmentBalanceId: contratoUnimed.id,
      description: "Plano de Saúde Unimed",
      amount: 68000,
      dueDate: on(-1, 10, "10:00"),
      competanceDate: on(-1, 1, "00:00"),
    });

    // Caso de Borda (OVERPAID): Água CORSAN (Provisão R$ 85,00, Pago R$ 100,00)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAguaCorsan.id,
      categoryBalanceId: subCategories.aguaSaneamento.id,
      description: "Fatura Água CORSAN",
      amount: 8500,
      dueDate: on(-1, 18, "08:00"),
      competanceDate: on(-1, 5, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAguaCorsan.id,
      description: "Pagamento Água CORSAN (Pago a Maior R$ 100,00)",
      amount: 10000,
      dueDate: on(-1, 18, "11:00"),
      competanceDate: on(-1, 5, "00:00"),
    });

    // Ciclo Condomínio: APENAS ACCRUAL sem pagamento (Gera status OVERDUE)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoCondominio.id,
      categoryBalanceId: subCategories.condominio.id,
      description: "Taxa Condominial Solar das Flores",
      amount: 45000,
      dueDate: on(-1, 25, "08:00"),
      competanceDate: on(-1, 25, "00:00"),
    });

    // Caso de Borda (Clamping dia 31 -> último dia do mês): Geek Box
    await createAccrual(prisma, {
      commitmentBalanceId: contratoGeekBoxDia31.id,
      categoryBalanceId: subCategories.clubesAssinatura.id,
      description: "Mensalidade Geek Box (Vence no Último Dia)",
      amount: 9990,
      dueDate: on(-1, 30, "08:00"),
      competanceDate: on(-1, 20, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoGeekBoxDia31.id,
      description: "Pagamento Geek Box",
      amount: 9990,
      dueDate: on(-1, 30, "14:00"),
      competanceDate: on(-1, 20, "00:00"),
    });

    await createTransfer(prisma, {
      fromBalanceId: nubank.id,
      toBalanceId: carteiraFisica.id,
      description: "Saque Banco24Horas para Carteira Física",
      amount: 20000,
      date: on(-1, 7, "16:20"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.deliveryPadaria.id,
      description: "Padaria & Confeitaria Colonial",
      amount: 4680,
      direction: MovementDirection.DEBIT,
      date: on(-1, 10, "08:40"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.uberTransporte.id,
      description: "Uber Viagens - Semana",
      amount: 7490,
      direction: MovementDirection.DEBIT,
      date: on(-1, 12, "22:10"),
    });

    await createTransfer(prisma, {
      fromBalanceId: itau.id,
      toBalanceId: nubank.id,
      description: "Transferência Pix Recebida - Conta Itaú",
      amount: 50000,
      date: on(-1, 14, "19:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.farmacia.id,
      description: "Farmácia Panvel - Medicamentos",
      amount: 11850,
      direction: MovementDirection.DEBIT,
      date: on(-1, 16, "12:45"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.streamingApps.id,
      description: "Assinatura Netflix & Spotify Duo",
      amount: 8480,
      direction: MovementDirection.DEBIT,
      date: on(-1, 18, "07:30"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.freelance.id,
      description: "Recebimento Freelance UI/UX Design",
      amount: 180000,
      direction: MovementDirection.CREDIT,
      date: on(-1, 20, "14:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.combustivel.id,
      description: "Posto Shell - Combustível",
      amount: 21000,
      direction: MovementDirection.DEBIT,
      date: on(-1, 22, "17:35"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.dividendosRendimentos.id,
      description: "Rendimento Automático CDI (100% CDI)",
      amount: 9240,
      direction: MovementDirection.CREDIT,
      date: on(-1, 24, "08:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      description: "Ajuste de Conciliação Bancária",
      amount: 1520,
      direction: MovementDirection.CREDIT,
      type: EntryType.ADJUSTMENT,
      date: on(-1, 25, "18:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.restaurantes.id,
      description: "Restaurante Outback Steakhouse",
      amount: 23450,
      direction: MovementDirection.DEBIT,
      date: on(-1, 27, "21:10"),
    });

    const compraFone = await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.comprasHobbies.id,
      description: "Compra Loja FastShop - Fone Bluetooth",
      amount: 38990,
      direction: MovementDirection.DEBIT,
      date: on(-1, 28, "16:20"),
    });
    await reverseEntry(prisma, {
      originalEntryId: compraFone.id,
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.comprasHobbies.id,
      description: "Estorno FastShop - Devolução Fone Bluetooth",
      amount: 38990,
      originalDirection: MovementDirection.DEBIT,
      date: on(-1, 29, "11:05"),
    });

    // --- MÊS ATUAL ---
    // Só entra o que já pode ter acontecido em qualquer dia do mês: pagamento é até hoje.
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.salarioClt.id,
      description: ENTRY_DESCRIPTIONS.salario,
      amount: 850000,
      direction: MovementDirection.CREDIT,
      date: on(0, 1, "10:00"),
    });

    // Ciclo Aluguel: ACCRUAL + SETTLEMENT (Quitado antecipadamente)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: ENTRY_DESCRIPTIONS.provisaoAluguel,
      amount: 280000,
      dueDate: on(0, 5, "08:00"),
      competanceDate: on(0, 5, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAluguel.id,
      description: ENTRY_DESCRIPTIONS.aluguel,
      amount: 280000,
      dueDate: at(timeline.upToToday(inMonth(0, 2)), "14:30"),
      competanceDate: on(0, 5, "00:00"),
    });

    // Lançamento com estorno no ciclo do mês passado
    const taxaExtraAluguel = await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: "Taxa Extraordinária de Reforma (Lançamento Indevido)",
      amount: 7500,
      dueDate: on(-1, 5, "08:00"),
      competanceDate: on(-1, 5, "00:00"),
    });
    await reverseEntry(prisma, {
      originalEntryId: taxaExtraAluguel.id,
      balanceId: contratoAluguel.id,
      counterpartBalanceId: subCategories.aluguel.id,
      description: "Estorno Taxa de Reforma - Cancelamento Administradora",
      amount: 7500,
      originalDirection: MovementDirection.DEBIT,
      date: on(-1, 6, "11:00"),
      competanceDate: on(-1, 5, "00:00"),
    });

    // Ciclo Unimed: ACCRUAL + SETTLEMENT PARCIAL (PARTIAL até vencer; depois, OVERDUE)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoUnimed.id,
      categoryBalanceId: subCategories.planoSaude.id,
      description: "Mensalidade Unimed",
      amount: 68000,
      dueDate: on(0, 10, "08:00"),
      competanceDate: on(0, 1, "00:00"),
    });
    await createSettlement(prisma, {
      walletBalanceId: itau.id,
      commitmentBalanceId: contratoUnimed.id,
      description: "Pagamento Parcial Mensalidade Unimed (50%)",
      amount: 34000,
      dueDate: at(timeline.upToToday(inMonth(0, 8)), "15:30"),
      competanceDate: on(0, 1, "00:00"),
    });

    // Ciclo Energia: APENAS ACCRUAL (Em aberto)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoEnergia.id,
      categoryBalanceId: subCategories.energiaGas.id,
      description: "Fatura Energia CEEE",
      amount: 24280,
      dueDate: on(0, 10, "08:00"),
      competanceDate: on(0, 3, "00:00"),
    });

    // Ciclo Internet: APENAS ACCRUAL (Em aberto)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoInternet.id,
      categoryBalanceId: subCategories.internetFibra.id,
      description: "Fatura Internet Fibra",
      amount: 12990,
      dueDate: on(0, 12, "08:00"),
      competanceDate: on(0, 5, "00:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.supermercado.id,
      description: ENTRY_DESCRIPTIONS.paoDeAcucar,
      amount: 45680,
      direction: MovementDirection.DEBIT,
      date: at(timeline.today, "19:45"),
    });

    await createTransfer(prisma, {
      fromBalanceId: nubank.id,
      toBalanceId: reservaSelic.id,
      description: "Transferência para Reserva de Emergência",
      amount: 150000,
      date: at(timeline.day(-1), "09:15"),
    });

    // =========================================================================
    // 5. TRANSAÇÕES EXTRAS NAS DEMAIS CARTEIRAS (Itaú e Carteira Física)
    // =========================================================================
    await createDirectEntry(prisma, {
      balanceId: itau.id,
      counterpartBalanceId: subCategories.restituicaoReembolsos.id,
      description: "Restituição Imposto de Renda (Lote 4)",
      amount: 142000,
      direction: MovementDirection.CREDIT,
      date: on(-1, 30, "09:00"),
    });

    await createDirectEntry(prisma, {
      balanceId: carteiraFisica.id,
      counterpartBalanceId: subCategories.supermercado.id,
      description: "Feira Livre de Domingo (Hortifruti)",
      amount: 8500,
      direction: MovementDirection.DEBIT,
      date: on(-1, 13, "10:30"),
    });

    await createDirectEntry(prisma, {
      balanceId: carteiraFisica.id,
      counterpartBalanceId: subCategories.estacionamentoPedagio.id,
      description: "Estacionamento Centro",
      amount: 2000,
      direction: MovementDirection.DEBIT,
      date: on(-1, 20, "15:00"),
    });
  },
};
