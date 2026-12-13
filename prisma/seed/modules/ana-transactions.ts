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

export const anaTransactionsModule: SeedModule = {
  name: "ana-transactions",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories", "ana-agreements"],
  async run(ctx) {
    const { prisma } = ctx;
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
    // 4. TRANSAÇÕES E CICLOS DE OBRIGAÇÕES (Ago a Out/2026 + Casos de Borda)
    // =========================================================================

    // Caso de Borda: Compra histórica em subcategoria hoje arquivada
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.jogosArquivada.id,
      description: "Steam Summer Sale - Baldur's Gate 3 (Subcategoria Arquivada)",
      amount: 19990,
      direction: MovementDirection.DEBIT,
      date: "2026-07-20T18:00:00Z",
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
      date: "2026-08-02T14:30:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.veterinarioVacinas.id,
      description: "Consulta Veterinária - Vacinação (Sem Appearance)",
      amount: 18000,
      direction: MovementDirection.DEBIT,
      date: "2026-08-03T11:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.cursosIdiomas.id,
      description: "Curso Online de TypeScript Avançado (Ícone Inválido)",
      amount: 25000,
      direction: MovementDirection.DEBIT,
      date: "2026-08-04T16:15:00Z",
    });

    // Ciclo Academia Agosto: dois ACCRUAL com subcategorias diferentes na mesma competência + SETTLEMENT -> multiple
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAcademia.id,
      categoryBalanceId: subCategories.academiaFitness.id,
      description: "Mensalidade Academia (Provisão Inicial - Saúde)",
      amount: 9990,
      dueDate: "2026-08-15T08:00:00Z",
      competanceDate: "2026-08-15T00:00:00Z",
    });
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAcademia.id,
      categoryBalanceId: subCategories.cinemaShows.id,
      description: "Evento Aulão Especial (Provisão Adicional - Lazer)",
      amount: 5000,
      dueDate: "2026-08-15T08:00:00Z",
      competanceDate: "2026-08-15T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAcademia.id,
      description: ENTRY_DESCRIPTIONS.academiaAgosto,
      amount: 14990,
      dueDate: "2026-08-15T10:00:00Z",
      competanceDate: "2026-08-15T00:00:00Z",
    });

    // --- AGOSTO / 2026 ---
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.salarioClt.id,
      description: ENTRY_DESCRIPTIONS.salarioAgosto,
      amount: 850000,
      direction: MovementDirection.CREDIT,
      type: EntryType.DIRECT,
      date: "2026-08-05T10:00:00Z",
    });

    // Ciclo Aluguel Agosto: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: ENTRY_DESCRIPTIONS.provisaoAluguelAgosto,
      amount: 280000,
      dueDate: "2026-08-05T08:00:00Z",
      competanceDate: "2026-08-05T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAluguel.id,
      description: ENTRY_DESCRIPTIONS.aluguelAgosto,
      amount: 280000,
      dueDate: "2026-08-06T14:20:00Z",
      competanceDate: "2026-08-05T00:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.supermercado.id,
      description: "Supermercado Carrefour - Compra Mensal",
      amount: 64250,
      direction: MovementDirection.DEBIT,
      date: "2026-08-08T18:30:00Z",
    });

    // Ciclo Energia Agosto: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoEnergia.id,
      categoryBalanceId: subCategories.energiaGas.id,
      description: "Fatura Energia CEEE (08/2026)",
      amount: 18940,
      dueDate: "2026-08-10T08:00:00Z",
      competanceDate: "2026-08-03T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoEnergia.id,
      description: "Conta de Energia CEEE Equatorial",
      amount: 18940,
      dueDate: "2026-08-10T11:15:00Z",
      competanceDate: "2026-08-03T00:00:00Z",
    });

    // Ciclo Internet Agosto: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoInternet.id,
      categoryBalanceId: subCategories.internetFibra.id,
      description: "Fatura Internet Fibra (08/2026)",
      amount: 12990,
      dueDate: "2026-08-12T08:00:00Z",
      competanceDate: "2026-08-05T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoInternet.id,
      description: "Internet Fibra 600Mb",
      amount: 12990,
      dueDate: "2026-08-12T09:00:00Z",
      competanceDate: "2026-08-05T00:00:00Z",
    });

    await createTransfer(prisma, {
      fromBalanceId: nubank.id,
      toBalanceId: reservaSelic.id,
      description: "Aporte Mensal Reserva de Emergência",
      amount: 150000,
      date: "2026-08-15T15:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.cinemaShows.id,
      description: "Cinema Cinemark + Pipoca",
      amount: 9400,
      direction: MovementDirection.DEBIT,
      date: "2026-08-18T20:30:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.combustivel.id,
      description: "Posto Ipiranga - Abastecimento Completo",
      amount: 24500,
      direction: MovementDirection.DEBIT,
      date: "2026-08-21T17:45:00Z",
    });

    const cobrancaDuplicadaAgo = await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.streamingApps.id,
      description: "Cobrança Duplicada - Apple Services",
      amount: 4990,
      direction: MovementDirection.DEBIT,
      date: "2026-08-24T13:10:00Z",
    });
    await reverseEntry(prisma, {
      originalEntryId: cobrancaDuplicadaAgo.id,
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.streamingApps.id,
      description: "Estorno Cobrança Duplicada - Apple Services",
      amount: 4990,
      originalDirection: MovementDirection.DEBIT,
      date: "2026-08-25T10:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.deliveryPadaria.id,
      description: "iFood - Sushi Delivery",
      amount: 13800,
      direction: MovementDirection.DEBIT,
      date: "2026-08-28T21:15:00Z",
    });

    // --- SETEMBRO / 2026 ---
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.dividendosRendimentos.id,
      description: "Dividendos FIIs (MXRF11 e HGLG11)",
      amount: 16450,
      direction: MovementDirection.CREDIT,
      date: "2026-09-02T11:30:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.salarioClt.id,
      description: "Salário Mensal - Tech Corp (Setembro)",
      amount: 850000,
      direction: MovementDirection.CREDIT,
      date: "2026-09-04T10:00:00Z",
    });

    // Ciclo Aluguel Setembro: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: "Provisão Aluguel Apartamento (09/2026)",
      amount: 280000,
      dueDate: "2026-09-05T08:00:00Z",
      competanceDate: "2026-09-05T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAluguel.id,
      description: "Aluguel Apartamento (Setembro)",
      amount: 280000,
      dueDate: "2026-09-05T14:00:00Z",
      competanceDate: "2026-09-05T00:00:00Z",
    });

    // Ciclo Energia Setembro: ACCRUAL + SETTLEMENT (Quitado)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoEnergia.id,
      categoryBalanceId: subCategories.energiaGas.id,
      description: "Fatura Energia CEEE (09/2026)",
      amount: 21500,
      dueDate: "2026-09-10T08:00:00Z",
      competanceDate: "2026-09-03T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoEnergia.id,
      description: "Conta de Energia CEEE Equatorial (Setembro)",
      amount: 21500,
      dueDate: "2026-09-10T10:30:00Z",
      competanceDate: "2026-09-03T00:00:00Z",
    });

    // Ciclo Unimed Setembro (Pago pelo Itaú)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoUnimed.id,
      categoryBalanceId: subCategories.planoSaude.id,
      description: "Mensalidade Unimed (09/2026)",
      amount: 68000,
      dueDate: "2026-09-10T08:00:00Z",
      competanceDate: "2026-09-01T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: itau.id,
      commitmentBalanceId: contratoUnimed.id,
      description: "Plano de Saúde Unimed",
      amount: 68000,
      dueDate: "2026-09-10T10:00:00Z",
      competanceDate: "2026-09-01T00:00:00Z",
    });

    // Caso de Borda (OVERPAID): Água CORSAN Setembro (Provisão R$ 85,00, Pago R$ 100,00)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAguaCorsan.id,
      categoryBalanceId: subCategories.aguaSaneamento.id,
      description: "Fatura Água CORSAN (09/2026)",
      amount: 8500,
      dueDate: "2026-09-18T08:00:00Z",
      competanceDate: "2026-09-05T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAguaCorsan.id,
      description: "Pagamento Água CORSAN (Pago a Maior R$ 100,00)",
      amount: 10000,
      dueDate: "2026-09-18T11:00:00Z",
      competanceDate: "2026-09-05T00:00:00Z",
    });

    // Ciclo Condomínio Setembro: APENAS ACCRUAL sem pagamento (Gera status OVERDUE)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoCondominio.id,
      categoryBalanceId: subCategories.condominio.id,
      description: "Taxa Condominial Solar das Flores (09/2026)",
      amount: 45000,
      dueDate: "2026-09-25T08:00:00Z",
      competanceDate: "2026-09-25T00:00:00Z",
    });

    // Caso de Borda (Clamping dia 31 -> 30/09): Geek Box Setembro
    await createAccrual(prisma, {
      commitmentBalanceId: contratoGeekBoxDia31.id,
      categoryBalanceId: subCategories.clubesAssinatura.id,
      description: "Mensalidade Geek Box (09/2026 - Clamping Dia 30)",
      amount: 9990,
      dueDate: "2026-09-30T08:00:00Z",
      competanceDate: "2026-09-20T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoGeekBoxDia31.id,
      description: "Pagamento Geek Box (Setembro)",
      amount: 9990,
      dueDate: "2026-09-30T14:00:00Z",
      competanceDate: "2026-09-20T00:00:00Z",
    });

    await createTransfer(prisma, {
      fromBalanceId: nubank.id,
      toBalanceId: carteiraFisica.id,
      description: "Saque Banco24Horas para Carteira Física",
      amount: 20000,
      date: "2026-09-07T16:20:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.deliveryPadaria.id,
      description: "Padaria & Confeitaria Colonial",
      amount: 4680,
      direction: MovementDirection.DEBIT,
      date: "2026-09-10T08:40:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.uberTransporte.id,
      description: "Uber Viagens - Semana",
      amount: 7490,
      direction: MovementDirection.DEBIT,
      date: "2026-09-12T22:10:00Z",
    });

    await createTransfer(prisma, {
      fromBalanceId: itau.id,
      toBalanceId: nubank.id,
      description: "Transferência Pix Recebida - Conta Itaú",
      amount: 50000,
      date: "2026-09-14T19:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.farmacia.id,
      description: "Farmácia Panvel - Medicamentos",
      amount: 11850,
      direction: MovementDirection.DEBIT,
      date: "2026-09-16T12:45:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.streamingApps.id,
      description: "Assinatura Netflix & Spotify Duo",
      amount: 8480,
      direction: MovementDirection.DEBIT,
      date: "2026-09-18T07:30:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.freelance.id,
      description: "Recebimento Freelance UI/UX Design",
      amount: 180000,
      direction: MovementDirection.CREDIT,
      date: "2026-09-20T14:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.combustivel.id,
      description: "Posto Shell - Combustível",
      amount: 21000,
      direction: MovementDirection.DEBIT,
      date: "2026-09-22T17:35:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.dividendosRendimentos.id,
      description: "Rendimento Automático CDI (100% CDI)",
      amount: 9240,
      direction: MovementDirection.CREDIT,
      date: "2026-09-24T08:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      description: "Ajuste de Conciliação Bancária",
      amount: 1520,
      direction: MovementDirection.CREDIT,
      type: EntryType.ADJUSTMENT,
      date: "2026-09-25T18:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.restaurantes.id,
      description: "Restaurante Outback Steakhouse",
      amount: 23450,
      direction: MovementDirection.DEBIT,
      date: "2026-09-27T21:10:00Z",
    });

    const compraFone = await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.comprasHobbies.id,
      description: "Compra Loja FastShop - Fone Bluetooth",
      amount: 38990,
      direction: MovementDirection.DEBIT,
      date: "2026-09-28T16:20:00Z",
    });
    await reverseEntry(prisma, {
      originalEntryId: compraFone.id,
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.comprasHobbies.id,
      description: "Estorno FastShop - Devolução Fone Bluetooth",
      amount: 38990,
      originalDirection: MovementDirection.DEBIT,
      date: "2026-09-29T11:05:00Z",
    });

    // --- OUTUBRO / 2026 ---
    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.salarioClt.id,
      description: "Salário Mensal - Tech Corp (Outubro)",
      amount: 850000,
      direction: MovementDirection.CREDIT,
      date: "2026-10-01T10:00:00Z",
    });

    // Ciclo Aluguel Outubro: ACCRUAL + SETTLEMENT (Quitado antecipadamente dia 02/10)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: "Provisão Aluguel Apartamento (10/2026)",
      amount: 280000,
      dueDate: "2026-10-05T08:00:00Z",
      competanceDate: "2026-10-05T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: nubank.id,
      commitmentBalanceId: contratoAluguel.id,
      description: "Aluguel Apartamento (Outubro)",
      amount: 280000,
      dueDate: "2026-10-02T14:30:00Z",
      competanceDate: "2026-10-05T00:00:00Z",
    });

    // Lançamento com estorno no ciclo de Outubro
    const taxaExtraAluguel = await createAccrual(prisma, {
      commitmentBalanceId: contratoAluguel.id,
      categoryBalanceId: subCategories.aluguel.id,
      description: "Taxa Extraordinária de Reforma (Lançamento Indevido)",
      amount: 7500,
      dueDate: "2026-10-05T08:00:00Z",
      competanceDate: "2026-10-05T00:00:00Z",
    });
    await reverseEntry(prisma, {
      originalEntryId: taxaExtraAluguel.id,
      balanceId: contratoAluguel.id,
      counterpartBalanceId: subCategories.aluguel.id,
      description: "Estorno Taxa de Reforma - Cancelamento Administradora",
      amount: 7500,
      originalDirection: MovementDirection.DEBIT,
      date: "2026-10-06T11:00:00Z",
      competanceDate: "2026-10-05T00:00:00Z",
    });

    // Ciclo Unimed Outubro: ACCRUAL + SETTLEMENT PARCIAL (Gera status PARTIAL)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoUnimed.id,
      categoryBalanceId: subCategories.planoSaude.id,
      description: "Mensalidade Unimed (10/2026)",
      amount: 68000,
      dueDate: "2026-10-10T08:00:00Z",
      competanceDate: "2026-10-01T00:00:00Z",
    });
    await createSettlement(prisma, {
      walletBalanceId: itau.id,
      commitmentBalanceId: contratoUnimed.id,
      description: "Pagamento Parcial Mensalidade Unimed (50%)",
      amount: 34000,
      dueDate: "2026-10-08T15:30:00Z",
      competanceDate: "2026-10-01T00:00:00Z",
    });

    // Ciclo Energia Outubro: APENAS ACCRUAL (Em aberto)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoEnergia.id,
      categoryBalanceId: subCategories.energiaGas.id,
      description: "Fatura Energia CEEE (10/2026) - Em Aberto",
      amount: 24280,
      dueDate: "2026-10-10T08:00:00Z",
      competanceDate: "2026-10-03T00:00:00Z",
    });

    // Ciclo Internet Outubro: APENAS ACCRUAL (Em aberto)
    await createAccrual(prisma, {
      commitmentBalanceId: contratoInternet.id,
      categoryBalanceId: subCategories.internetFibra.id,
      description: "Fatura Internet Fibra (10/2026) - Em Aberto",
      amount: 12990,
      dueDate: "2026-10-12T08:00:00Z",
      competanceDate: "2026-10-05T00:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: nubank.id,
      counterpartBalanceId: subCategories.supermercado.id,
      description: ENTRY_DESCRIPTIONS.paoDeAcucar,
      amount: 45680,
      direction: MovementDirection.DEBIT,
      date: "2026-10-03T19:45:00Z",
    });

    await createTransfer(prisma, {
      fromBalanceId: nubank.id,
      toBalanceId: reservaSelic.id,
      description: "Transferência para Reserva de Emergência",
      amount: 150000,
      date: "2026-10-04T09:15:00Z",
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
      date: "2026-09-30T09:00:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: carteiraFisica.id,
      counterpartBalanceId: subCategories.supermercado.id,
      description: "Feira Livre de Domingo (Hortifruti)",
      amount: 8500,
      direction: MovementDirection.DEBIT,
      date: "2026-09-13T10:30:00Z",
    });

    await createDirectEntry(prisma, {
      balanceId: carteiraFisica.id,
      counterpartBalanceId: subCategories.estacionamentoPedagio.id,
      description: "Estacionamento Centro",
      amount: 2000,
      direction: MovementDirection.DEBIT,
      date: "2026-09-20T15:00:00Z",
    });
  },
};
