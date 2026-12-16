import { BalanceType, CycleFrequency } from "../../generated/prisma/enums";
import { createAgreements } from "../factories/agreement.factory";
import { ANA_AGREEMENTS, ANA_CATEGORIES, ANA_USER } from "../keys";
import type { SeedModule } from "../types";

export const anaAgreementsModule: SeedModule = {
  name: "ana-agreements",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-wallets", "ana-categories"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = ctx.get(ANA_USER);
    const { sub: subCategories } = ctx.get(ANA_CATEGORIES);

    // =========================================================================
    // 3. CONTRATOS E OBRIGAÇÕES RECORRENTES (PAYABLE/RECEIVABLE + AGREEMENT + RULES)
    // Regra: Todos os agreements (exceto repasses) apontam para uma SUBCATEGORIA padrão.
    // =========================================================================
    const [
      contratoAluguel,
      contratoEnergia,
      contratoInternet,
      contratoUnimed,
      , // Caso 5 (IPVA anual): nada lê depois
      , // Caso 6 (inglês encerrado): nada lê depois
      , // Caso 7 (freelance): nada lê depois
      , // Caso 8 (dividendos): nada lê depois
      contratoCondominio,
      contratoAcademia,
      contratoAguaCorsan,
      contratoGeekBoxDia31,
    ] = await createAgreements(prisma, space, [
      {
        // Caso 1: Contrato com linha do tempo completa (PAST, CURRENT e FUTURE agendada) e histórico de reajustes
        name: "Aluguel Apartamento",
        categoryId: subCategories.aluguel.id,
        startsAt: "2025-01-01",
        amountEntries: [
          { amount: 250000, effectiveAt: "2025-01-01", reason: "Valor Inicial do Contrato" },
          { amount: 30000, effectiveAt: "2026-01-01", reason: "Reajuste Anual IGPM (12%)" },
          { amount: 20000, effectiveAt: "2027-01-01", reason: "Reajuste Contratual Previsto" },
        ],
        rules: [
          { effectiveFrom: "2025-01-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 10 }, // PAST
          { effectiveFrom: "2026-05-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 5 },  // CURRENT
          { effectiveFrom: "2026-12-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 8 },  // FUTURE
        ],
      },
      {
        // Caso 2: Contrato de Concessionária (Com dia de fechamento/leitura e vencimento)
        name: "Conta de Energia CEEE Equatorial",
        categoryId: subCategories.energiaGas.id,
        amount: 21500,
        startsAt: "2025-03-01",
        rules: [
          { effectiveFrom: "2025-03-01", frequency: CycleFrequency.MONTHLY, closingDay: 3, dueDay: 10 },
        ],
      },
      {
        // Caso 3: Assinatura / Fibra
        name: "Internet Fibra 600Mb",
        categoryId: subCategories.internetFibra.id,
        amount: 12990,
        startsAt: "2025-06-01",
        rules: [
          { effectiveFrom: "2025-06-01", frequency: CycleFrequency.MONTHLY, closingDay: 5, dueDay: 12 },
        ],
      },
      {
        // Caso 4: Plano de Saúde pago via Itaú (Testa quitação integral em Set e parcial em Out)
        name: "Plano de Saúde Unimed",
        categoryId: subCategories.planoSaude.id,
        amount: 68000,
        startsAt: "2025-01-01",
        rules: [
          { effectiveFrom: "2025-01-01", frequency: CycleFrequency.MONTHLY, closingDay: 1, dueDay: 10 },
        ],
      },
      {
        // Caso 5: Obrigação de Frequência Anual (YEARLY)
        name: "IPVA & Licenciamento Anual",
        categoryId: subCategories.ipvaSeguroAuto.id,
        amount: 89300,
        startsAt: "2025-01-01",
        rules: [
          { effectiveFrom: "2025-01-01", frequency: CycleFrequency.YEARLY, interval: 1, closingDay: null, dueDay: 20, dueMonth: 1 },
        ],
      },
      {
        // Caso 6: Contrato Encerrado (endsAt no passado -> testa filtro de inativos/encerrados)
        name: "Curso de Inglês Britânico",
        categoryId: subCategories.cursosIdiomas.id,
        amount: 25000,
        startsAt: "2025-02-01",
        endsAt: "2026-07-31",
        isActive: false,
        rules: [
          { effectiveFrom: "2025-02-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 15 },
        ],
      },
      {
        // Caso 7: Recebimento Recorrente (RECEIVABLE)
        name: "Freelance Mensal - Agência XYZ",
        categoryId: subCategories.freelance.id,
        amount: 180000,
        balanceType: BalanceType.RECEIVABLE,
        startsAt: "2026-01-01",
        rules: [
          { effectiveFrom: "2026-01-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 20 },
        ],
      },
      {
        // Caso 8: Recebimento Anual (RECEIVABLE)
        name: "Dividendos Empresa Familiar",
        categoryId: subCategories.dividendosRendimentos.id,
        amount: 1500000,
        balanceType: BalanceType.RECEIVABLE,
        startsAt: "2025-01-01",
        rules: [
          { effectiveFrom: "2025-01-01", frequency: CycleFrequency.YEARLY, interval: 1, closingDay: null, dueDay: 15, dueMonth: 12 },
        ],
      },
      {
        // Caso 9: Condomínio Residencial - Usado para testar status OVERDUE (Setembro sem pagamento)
        name: "Condomínio Edifício Solar das Flores",
        categoryId: subCategories.condominio.id,
        amount: 45000,
        startsAt: "2026-06-01",
        rules: [
          { effectiveFrom: "2026-06-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 25 },
        ],
      },
      {
        // Caso 10: Academia & Bem-Estar - Usado para testar múltiplas subcategorias no mesmo ciclo (multiple)
        name: "Academia Smart Fit Club",
        categoryId: subCategories.academiaFitness.id,
        amount: 14990,
        startsAt: "2026-08-01",
        rules: [
          { effectiveFrom: "2026-08-01", frequency: CycleFrequency.MONTHLY, closingDay: null, dueDay: 15 },
        ],
      },
      {
        // Caso 11 (Novo Caso de Borda): Pagamento a maior (OVERPAID) gerando crédito no contrato
        name: "Água & Saneamento CORSAN",
        categoryId: subCategories.aguaSaneamento.id,
        amount: 8500,
        startsAt: "2026-01-01",
        rules: [
          { effectiveFrom: "2026-01-01", frequency: CycleFrequency.MONTHLY, closingDay: 5, dueDay: 18 },
        ],
      },
      {
        // Caso 12 (Novo Caso de Borda): Regra com vencimento no dia 31 (Clamping em Fev/Abr/Jun/Set/Nov)
        name: "Clube de Assinatura Geek Box",
        categoryId: subCategories.clubesAssinatura.id,
        amount: 9990,
        startsAt: "2026-01-31",
        rules: [
          { effectiveFrom: "2026-01-31", frequency: CycleFrequency.MONTHLY, closingDay: 20, dueDay: 31 },
        ],
      },
    ]);

    ctx.set(ANA_AGREEMENTS, {
      contratoAluguel,
      contratoEnergia,
      contratoInternet,
      contratoCondominio,
      contratoUnimed,
      contratoAcademia,
      contratoAguaCorsan,
      contratoGeekBoxDia31,
    });
  },
};
