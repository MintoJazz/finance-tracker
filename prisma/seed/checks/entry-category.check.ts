import { prisma } from "@/lib/server/prisma";
import { ENTRY_DESCRIPTIONS, FAMILY_CONTEXT_NAME } from "../presets/scenario-keys";
import { USERS } from "../presets/users.preset";

interface ViewRow {
  entryId: number;
  contextId: number;
  kind: string;
  categoryBalanceId: number | null;
  creditBalanceId: number | null;
}

const CONTEXTS = {
  Ana: USERS.ana.defaultContextName,
  Bruno: USERS.bruno.defaultContextName,
  Carla: USERS.carla.defaultContextName,
  Diego: USERS.diego.defaultContextName,
  Eduarda: USERS.eduarda.defaultContextName,
  [FAMILY_CONTEXT_NAME]: FAMILY_CONTEXT_NAME,
} as const;

interface ExpectedScenario {
  scenario: string;
  entryDescription: string;
  contextName: keyof typeof CONTEXTS;
  expectedKind: string;
  /** Nome da subcategoria ou, na quitação de fatura, do cartão. */
  expectedCatOrCreditName?: string;
}

const SCENARIOS: readonly ExpectedScenario[] = [
  {
    scenario: "1. Despesa Direta Única",
    entryDescription: ENTRY_DESCRIPTIONS.paoDeAcucar,
    contextName: "Ana",
    expectedKind: "category",
    expectedCatOrCreditName: "Supermercado & Feira",
  },
  {
    scenario: "2. Receita Direta Única",
    entryDescription: ENTRY_DESCRIPTIONS.salarioAgosto,
    contextName: "Ana",
    expectedKind: "category",
    expectedCatOrCreditName: "Salário Mensal CLT",
  },
  {
    scenario: "3. Split na Carteira",
    entryDescription: ENTRY_DESCRIPTIONS.splitCarteira,
    contextName: "Ana",
    expectedKind: "multiple",
  },
  {
    scenario: "4. Split no Cartão",
    entryDescription: ENTRY_DESCRIPTIONS.splitCartao,
    contextName: "Ana",
    expectedKind: "multiple",
  },
  {
    scenario: "5. Estorno no Cartão (REVERSAL)",
    entryDescription: ENTRY_DESCRIPTIONS.estornoIngresso,
    contextName: "Ana",
    expectedKind: "category",
    expectedCatOrCreditName: "Cinema, Shows & Eventos",
  },
  {
    scenario: "6. Pagamento Fatura Cartão",
    entryDescription: ENTRY_DESCRIPTIONS.faturaAgosto,
    contextName: "Ana",
    expectedKind: "credit-settlement",
    expectedCatOrCreditName: "Nubank Ultravioleta Mastercard Black",
  },
  {
    scenario: "7. Provisão Contrato (ACCRUAL)",
    entryDescription: ENTRY_DESCRIPTIONS.provisaoAluguelAgosto,
    contextName: "Ana",
    expectedKind: "category",
    expectedCatOrCreditName: "Aluguel & Encargos",
  },
  {
    scenario: "8. Quitação Contrato (SETTLEMENT)",
    entryDescription: ENTRY_DESCRIPTIONS.aluguelAgosto,
    contextName: "Ana",
    expectedKind: "category",
    expectedCatOrCreditName: "Aluguel & Encargos",
  },
  {
    scenario: "9. Quitação Contrato Multicategorias",
    entryDescription: ENTRY_DESCRIPTIONS.academiaAgosto,
    contextName: "Ana",
    expectedKind: "multiple",
  },
  {
    scenario: "10a. Cobrança Raiz (Ctx Credor)",
    entryDescription: ENTRY_DESCRIPTIONS.cobrancaAlmocoDiego,
    contextName: "Ana",
    expectedKind: "category",
    expectedCatOrCreditName: "Restaurantes & Bistrôs",
  },
  {
    scenario: "10b. Cobrança Raiz Aceita (Ctx Devedor)",
    entryDescription: ENTRY_DESCRIPTIONS.cobrancaAlmocoDiego,
    contextName: "Diego",
    expectedKind: "category",
    expectedCatOrCreditName: "Restaurantes & Bares",
  },
  {
    scenario: "10c. Cobrança Pendente (Ctx Devedor)",
    entryDescription: ENTRY_DESCRIPTIONS.cobrancaCafeEduarda,
    contextName: "Eduarda",
    expectedKind: "none",
  },
  {
    scenario: "14a. Cascata Passagem (Ctx Intermediário)",
    entryDescription: ENTRY_DESCRIPTIONS.recebimentoFestivalCarla,
    contextName: "Ana",
    expectedKind: "pass-through",
    expectedCatOrCreditName: "Cinema, Shows & Eventos",
  },
  {
    scenario: "14b. Cascata Alívio (Ctx Credor Raiz)",
    entryDescription: ENTRY_DESCRIPTIONS.recebimentoFestivalCarla,
    contextName: "Bruno",
    expectedKind: "category",
    expectedCatOrCreditName: "Shows, Cinema & Eventos",
  },
  {
    scenario: "14c. Cascata Ônus (Ctx Devedor Filho)",
    entryDescription: ENTRY_DESCRIPTIONS.recebimentoFestivalCarla,
    contextName: "Carla",
    expectedKind: "category",
    expectedCatOrCreditName: "Shows, Cinema & Eventos",
  },
  {
    scenario: "15. Rateio Obrigação Grupo (Ctx Grupo)",
    entryDescription: ENTRY_DESCRIPTIONS.rateioCondominioAna,
    contextName: FAMILY_CONTEXT_NAME,
    expectedKind: "category",
    expectedCatOrCreditName: "Condomínio",
  },
];

interface ScenarioResult extends ExpectedScenario {
  actualKind: string;
  actualCatOrCreditName?: string;
  status: "MATCH" | "UNEXPECTED_DIFF" | "NOT_FOUND";
  /** Registro esperado que não existe no banco. */
  missing?: string;
}

async function runCheck() {
  const args = process.argv.slice(2);
  const runExplain = args.includes("--explain");

  console.log("================================================================================");
  console.log("🔍 VALIDAÇÃO DE CONSISTÊNCIA: ÁRVORE DE BALANCES & vw_entry_category");
  console.log("================================================================================\n");

  // ---------------------------------------------------------------------------
  // 0. Validação Estrutural da Árvore de Balances e Subcategorias
  // ---------------------------------------------------------------------------
  const deepCategories = await prisma.$queryRaw<Array<{ id: number; name: string }>>`
    SELECT c.id, c.name
    FROM "Balance" c
    JOIN "Balance" p ON p.id = c."parentId"
    WHERE c."balanceType" = 'CATEGORY'
      AND p."balanceType" = 'CATEGORY'
      AND p."parentId" IS NOT NULL;
  `;

  const movementsOnRootCategory = await prisma.$queryRaw<
    Array<{ movementId: number; entryDescription: string; categoryName: string }>
  >`
    SELECT m.id AS "movementId", e.description AS "entryDescription", b.name AS "categoryName"
    FROM "Movement" m
    JOIN "Balance" b ON b.id = m."balanceId"
    JOIN "Entry" e ON e.id = m."entryId"
    WHERE b."balanceType" = 'CATEGORY'
      AND b."parentId" IS NULL;
  `;

  if (deepCategories.length > 0) {
    console.error("❌ ERRO ESTRUTURAL: Existem subcategorias com mais de 1 nível de profundidade:", deepCategories);
    process.exitCode = 1;
  } else {
    console.log("✅ Regra 1 Nível de Subcategorias: Nenhuma categoria excede 2 níveis (Pai -> Subcategoria).");
  }

  if (movementsOnRootCategory.length > 0) {
    console.error("❌ ERRO ESTRUTURAL: Existem entries apontando para categorias-pai em vez de subcategorias:", movementsOnRootCategory);
    process.exitCode = 1;
  } else {
    console.log("✅ Regra de Movimentos Folha: 100% dos movimentos em categorias apontam para subcategorias.\n");
  }

  // 1. Estatística Global da View
  const distribution = await prisma.$queryRaw<Array<{ kind: string; count: bigint }>>`
    SELECT kind, COUNT(*) AS count
    FROM vw_entry_category
    GROUP BY kind
    ORDER BY count DESC;
  `;

  console.log("📊 Distribuição Global de 'kind' em vw_entry_category:");
  console.table(
    distribution.map((d) => ({
      kind: d.kind,
      total: Number(d.count),
    }))
  );
  console.log();

  async function getViewRow(entryId: number, contextId: number): Promise<ViewRow | null> {
    const rows = await prisma.$queryRaw<ViewRow[]>`
      SELECT "entryId", "contextId", kind, "categoryBalanceId", "creditBalanceId"
      FROM vw_entry_category
      WHERE "entryId" = ${entryId} AND "contextId" = ${contextId}
      LIMIT 1;
    `;
    return rows[0] || null;
  }

  async function getBalanceName(balanceId: number | null): Promise<string | undefined> {
    if (!balanceId) return undefined;
    const b = await prisma.balance.findUnique({
      where: { id: balanceId },
      select: { name: true },
    });
    return b?.name;
  }

  async function findContext(name: string) {
    return prisma.financialContext.findFirst({ where: { name } });
  }

  async function checkScenario(expected: ExpectedScenario): Promise<ScenarioResult> {
    const notFound = (missing: string): ScenarioResult => ({
      ...expected,
      actualKind: "-",
      status: "NOT_FOUND",
      missing,
    });

    const contextName = CONTEXTS[expected.contextName];
    const context = await findContext(contextName);
    if (!context) return notFound(`contexto "${contextName}"`);

    const entry = await prisma.entry.findFirst({
      where: { description: expected.entryDescription },
    });
    if (!entry) return notFound(`lançamento "${expected.entryDescription}"`);

    const row = await getViewRow(entry.id, context.id);
    if (!row) {
      return notFound(
        `linha de vw_entry_category para "${expected.entryDescription}" em "${contextName}"`
      );
    }

    const isSettlement = expected.expectedKind === "credit-settlement";
    const actualName = await getBalanceName(
      isSettlement ? row.creditBalanceId : row.categoryBalanceId
    );
    const matches =
      row.kind === expected.expectedKind &&
      (!expected.expectedCatOrCreditName || actualName === expected.expectedCatOrCreditName);

    return {
      ...expected,
      actualKind: row.kind,
      actualCatOrCreditName: actualName,
      status: matches ? "MATCH" : "UNEXPECTED_DIFF",
    };
  }

  const results: ScenarioResult[] = [];
  for (const expected of SCENARIOS) results.push(await checkScenario(expected));

  console.log("📋 Tabela Comparativa de Cenários (Esperado de Negócio vs Obtido da View):");
  console.table(
    results.map((r) => ({
      Cenário: r.scenario,
      Contexto: r.contextName,
      "Kind Esperado": r.expectedKind,
      "Kind Obtido": r.actualKind,
      "Subcategoria/Crédito Obtido": r.actualCatOrCreditName || "-",
      Status: r.status,
    }))
  );

  const failures = results.filter((r) => r.status !== "MATCH");
  if (failures.length > 0) {
    console.error("\n❌ ERRO: Divergências Inesperadas Detectadas:");
    failures.forEach((f) => {
      console.error(
        f.missing
          ? `  - [${f.scenario}]: registro esperado não encontrado: ${f.missing}`
          : `  - [${f.scenario}]: Esperado '${f.expectedKind}' (${f.expectedCatOrCreditName ?? "-"}), obtido '${f.actualKind}' (${f.actualCatOrCreditName ?? "-"})`
      );
    });
    process.exitCode = 1;
  } else {
    console.log("\n✅ Todos os cenários e árvores de subcategorias/repasses estão 100% consistentes!");
  }

  if (runExplain) {
    const anaContext = await findContext(CONTEXTS.Ana);
    const nubankWallet =
      anaContext &&
      (await prisma.balance.findFirst({
        where: { name: "Conta Nubank", contextId: anaContext.id },
      }));
    if (!nubankWallet) {
      console.error('❌ --explain: carteira "Conta Nubank" da Ana não encontrada.');
      process.exitCode = 1;
      return;
    }

    const explainQuery = `
      EXPLAIN (ANALYZE, BUFFERS, COSTS, TIMING, VERBOSE)
      SELECT 
          m.id AS "movementId",
          m."balanceId",
          m.amount,
          m.direction,
          e.id AS "entryId",
          e.description,
          e."dueDate",
          e.type AS "entryType",
          vc.kind,
          vc."categoryBalanceId",
          vc."creditBalanceId",
          cat.name AS "categoryName",
          parent_cat.name AS "parentCategoryName"
      FROM "Movement" m
      JOIN "Entry" e ON e.id = m."entryId"
      JOIN "Balance" b ON b.id = m."balanceId"
      LEFT JOIN vw_entry_category vc ON vc."entryId" = e.id AND vc."contextId" = b."contextId"
      LEFT JOIN "Balance" cat ON cat.id = vc."categoryBalanceId"
      LEFT JOIN "Balance" parent_cat ON parent_cat.id = cat."parentId"
      WHERE m."balanceId" = ${nubankWallet.id}
        AND e."dueDate" >= '2026-08-01T00:00:00Z'::timestamptz
        AND e."dueDate" <= '2026-09-30T23:59:59Z'::timestamptz
      ORDER BY e."dueDate" DESC, m.id DESC;
    `;
    const explainRows = await prisma.$queryRawUnsafe<Array<{ "QUERY PLAN": string }>>(explainQuery);
    console.log(explainRows.map((r) => r["QUERY PLAN"]).join("\n"));
  }
}

runCheck()
  .catch((e) => {
    console.error("Erro na verificação:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });