/**
 * Invariantes de banco e do razão (`.agents/rules/database/`) expressas como consultas
 * que devem retornar ZERO linhas. Cada linha devolvida é uma violação, identificada por `ref`.
 *
 * Ferramenta de auditoria: varre todos os contextos de propósito, por isso vive fora de
 * `modules/` (onde SQL cru exige `contextId`, `DIR-ARQ-011`). Nenhuma consulta recebe entrada
 * externa; todas são constantes.
 */
export interface LedgerInvariant {
  /** Regra em `.agents/rules/database/` (ex.: `DIR-DB-024`). */
  rule: string;
  /** Identificador estável da checagem dentro da regra. */
  id: string;
  description: string;
  /**
   * Consulta que devolve uma coluna `ref` (texto) por violação. Prefira chaves naturais
   * (nomes, descrições) a IDs quando a violação puder entrar na allowlist: IDs mudam a cada seed.
   */
  sql: string;
}

export const LEDGER_INVARIANTS: LedgerInvariant[] = [
  {
    rule: "DIR-DB-003",
    id: "entry-single-context",
    description:
      "Todos os Movements de uma Entry pertencem ao mesmo FinancialContext, exceto cobranças CLAIM_* (DIR-DB-043/044)",
    sql: `
      SELECT 'entry:' || m."entryId" AS ref
      FROM "Movement" m
      JOIN "Balance" b ON b.id = m."balanceId"
      JOIN "Entry" e ON e.id = m."entryId"
      WHERE e.type NOT IN ('CLAIM_OPENING', 'CLAIM_PAYMENT', 'CLAIM_RECEIPT')
      GROUP BY m."entryId"
      HAVING COUNT(DISTINCT b."contextId") > 1`,
  },
  {
    rule: "DIR-DB-005",
    id: "context-has-manager",
    description: "Todo FinancialContext tem ao menos um membro ACTIVE com papel OWNER ou ADMIN",
    sql: `
      SELECT 'context:' || fc.id AS ref
      FROM "FinancialContext" fc
      WHERE NOT EXISTS (
        SELECT 1 FROM "ContextMember" cm
        WHERE cm."contextId" = fc.id AND cm.status = 'ACTIVE' AND cm.role IN ('OWNER', 'ADMIN')
      )`,
  },
  {
    rule: "DIR-DB-006",
    id: "member-status-dates",
    description: "PENDING sem joinedAt; ACTIVE com joinedAt; REMOVED com removedAt",
    sql: `
      SELECT 'member:' || cm."contextId" || '/' || cm."partyId" AS ref
      FROM "ContextMember" cm
      WHERE (cm.status = 'PENDING' AND cm."joinedAt" IS NOT NULL)
         OR (cm.status = 'ACTIVE' AND cm."joinedAt" IS NULL)
         OR (cm.status = 'REMOVED' AND cm."removedAt" IS NULL)`,
  },
  {
    rule: "DIR-DB-008",
    id: "category-movement-on-leaf",
    description: "Movement em CATEGORY só aponta para subcategoria (parentId preenchido)",
    sql: `
      SELECT 'movement:' || m.id AS ref
      FROM "Movement" m JOIN "Balance" b ON b.id = m."balanceId"
      WHERE b."balanceType" = 'CATEGORY' AND b."parentId" IS NULL`,
  },
  {
    rule: "DIR-DB-009",
    id: "patrimonial-is-root",
    description: "WALLET, CREDIT e RESERVE não têm parentId",
    sql: `
      SELECT 'balance:' || b.id AS ref
      FROM "Balance" b
      WHERE b."balanceType" IN ('WALLET', 'CREDIT', 'RESERVE') AND b."parentId" IS NOT NULL`,
  },
  {
    rule: "DIR-DB-010",
    id: "commitment-has-category-ancestor",
    description:
      "PAYABLE, RECEIVABLE e INSTALLMENT com lançamento que vale têm um ancestral CATEGORY, exceto contas de cobrança (CLAIM_OPENING), que podem esperar o aceite (DIR-DB-043/044)",
    sql: `
      WITH RECURSIVE up AS (
        SELECT b.id AS origin, b."parentId" AS current
        FROM "Balance" b
        WHERE b."balanceType" IN ('PAYABLE', 'RECEIVABLE', 'INSTALLMENT')
        UNION ALL
        SELECT up.origin, p."parentId"
        FROM up JOIN "Balance" p ON p.id = up.current
        WHERE p."balanceType" <> 'CATEGORY'
      )
      SELECT 'balance:' || b.id AS ref
      FROM "Balance" b
      WHERE b."balanceType" IN ('PAYABLE', 'RECEIVABLE', 'INSTALLMENT')
        AND EXISTS (
          SELECT 1 FROM "Movement" lm JOIN "Entry" le ON le.id = lm."entryId"
          WHERE lm."balanceId" = b.id AND le."reversesEntryId" IS NULL
            -- A dispensa de ciclo não tem valor a classificar
            AND NOT (le.type = 'ADJUSTMENT' AND lm.amount = 0)
            AND NOT EXISTS (SELECT 1 FROM "Entry" rev WHERE rev."reversesEntryId" = le.id)
        )
        AND NOT EXISTS (
          SELECT 1 FROM up JOIN "Balance" p ON p.id = up.current
          WHERE up.origin = b.id AND p."balanceType" = 'CATEGORY'
        )
        AND NOT EXISTS (
          SELECT 1 FROM "Movement" cm JOIN "Entry" ce ON ce.id = cm."entryId"
          WHERE cm."balanceId" = b.id AND ce.type = 'CLAIM_OPENING'
        )`,
  },
  {
    rule: "DIR-DB-010",
    id: "accrual-has-category",
    description: "Todo ACCRUAL que vale tem uma perna em CATEGORY: o acordo pode não ter categoria, o lançamento sempre tem",
    sql: `
      SELECT 'entry:' || e.description || ' ' || e."dueDate"::date AS ref
      FROM "Entry" e
      WHERE e.type = 'ACCRUAL' AND e."reversesEntryId" IS NULL
        AND NOT EXISTS (SELECT 1 FROM "Entry" rev WHERE rev."reversesEntryId" = e.id)
        AND NOT EXISTS (
          SELECT 1 FROM "Movement" m JOIN "Balance" b ON b.id = m."balanceId"
          WHERE m."entryId" = e.id AND b."balanceType" = 'CATEGORY'
        )`,
  },
  {
    rule: "DIR-DB-011",
    id: "no-movement-after-removal",
    description: "Balance removido não recebe Movements criados depois de removedAt",
    sql: `
      SELECT 'balance:' || b.name || ' <- entry:' || e.description AS ref
      FROM "Movement" m
      JOIN "Balance" b ON b.id = m."balanceId"
      JOIN "Entry" e ON e.id = m."entryId"
      WHERE b."removedAt" IS NOT NULL AND e."createdAt" > b."removedAt"`,
  },
  {
    rule: "DIR-DB-014",
    id: "once-has-interval-1",
    description: "Agreement com frequency ONCE tem interval = 1",
    sql: `
      SELECT 'agreement:' || a."balanceId" AS ref
      FROM "Agreement" a
      WHERE a.frequency = 'ONCE' AND a.interval <> 1`,
  },
  {
    rule: "DIR-DB-016",
    id: "months-only-yearly",
    description: "dueMonth é obrigatório em Agreement YEARLY; dueMonth e closingMonth são NULL nas demais frequências",
    sql: `
      SELECT 'cycleRule:' || r.id AS ref
      FROM "CycleRule" r JOIN "Agreement" a ON a."balanceId" = r."agreementId"
      WHERE (a.frequency <> 'YEARLY' AND (r."dueMonth" IS NOT NULL OR r."closingMonth" IS NOT NULL))
         OR (a.frequency = 'YEARLY' AND r."dueMonth" IS NULL)`,
  },
  {
    rule: "DIR-DB-019",
    id: "amount-entry-positive",
    description: "AgreementAmountEntry.amount é positivo",
    sql: `
      SELECT 'amountEntry:' || ae.id AS ref
      FROM "AgreementAmountEntry" ae
      WHERE ae.amount <= 0`,
  },
  {
    rule: "DIR-DB-003",
    id: "settlement-rule-single-context",
    description:
      "O destino de uma regra de baixa pertence ao mesmo FinancialContext do dono, exceto de conta a pagar para conta a receber (cobrança entre espaços)",
    sql: `
      SELECT 'settlementRule:' || r.id AS ref
      FROM "SettlementRule" r
      JOIN "Balance" owner ON owner.id = r."agreementId"
      JOIN "Balance" dest  ON dest.id = r."destinationBalanceId"
      WHERE owner."contextId" <> dest."contextId"
        AND NOT (owner."balanceType" = 'PAYABLE' AND dest."balanceType" = 'RECEIVABLE')`,
  },
  {
    rule: "DIR-DB-050",
    id: "installment-transfer-matches-rule",
    description:
      "TRANSFER vivo de parcelamento aponta para o cartão da regra de baixa vigente na competência, exceto em fatura já paga (a parcela adiantada fica no cartão antigo)",
    sql: `
      WITH live AS (
        SELECT e.id, i.id AS "installmentId", i.name, cm."balanceId" AS "cardId",
               COALESCE(e."competanceDate", e."dueDate")::date AS ref
        FROM "Balance" i
        JOIN "Movement" m  ON m."balanceId" = i.id
        JOIN "Entry" e     ON e.id = m."entryId" AND e.type = 'TRANSFER'
        JOIN "Movement" cm ON cm."entryId" = e.id
        JOIN "Balance" cb  ON cb.id = cm."balanceId" AND cb."balanceType" = 'CREDIT'
        WHERE i."balanceType" = 'INSTALLMENT'
          AND e."reversesEntryId" IS NULL
          AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id)
      ),
      diverging AS (
        SELECT l.*
        FROM live l
        WHERE l."cardId" IS DISTINCT FROM (
          SELECT sr."destinationBalanceId"
          FROM "SettlementRule" sr
          WHERE sr."agreementId" = l."installmentId" AND sr."effectiveFrom" <= l.ref
          ORDER BY sr."effectiveFrom" DESC
          LIMIT 1
        )
      ),
      -- Janela da fatura da parcela divergente, para saber se ela já foi paga
      closing AS (
        SELECT d.*, COALESCE(cr."closingDay", cr."dueDay", 31) AS "closeDay",
               (date_trunc('month', d.ref)
                 + CASE WHEN EXTRACT(day FROM d.ref) <= COALESCE(cr."closingDay", cr."dueDay", 31)
                        THEN INTERVAL '0 month' ELSE INTERVAL '1 month' END)::date AS month
        FROM diverging d
        LEFT JOIN LATERAL (
          SELECT r."closingDay", r."dueDay"
          FROM "CycleRule" r
          WHERE r."agreementId" = d."cardId"
          ORDER BY (r."effectiveFrom" <= d.ref) DESC,
                   CASE WHEN r."effectiveFrom" <= d.ref THEN r."effectiveFrom" END DESC NULLS LAST,
                   r."effectiveFrom" ASC
          LIMIT 1
        ) cr ON TRUE
      ),
      win AS (
        SELECT c.*,
               (c.month + (LEAST(c."closeDay", EXTRACT(day FROM (c.month + INTERVAL '1 month - 1 day'))::int) - 1)
                 * INTERVAL '1 day')::date AS "winTo",
               ((c.month - INTERVAL '1 month')
                 + (LEAST(c."closeDay", EXTRACT(day FROM (c.month - INTERVAL '1 day'))::int) - 1) * INTERVAL '1 day'
                 + INTERVAL '1 day')::date AS "winFrom"
        FROM closing c
      )
      SELECT 'installment:' || w.name || ' @ ' || w.ref AS ref
      FROM win w
      WHERE (
        SELECT COALESCE(SUM(-m.amount), 0)
        FROM "Movement" m
        JOIN "Entry" e ON e.id = m."entryId"
        WHERE m."balanceId" = w."cardId"
          AND e."reversesEntryId" IS NULL
          AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id)
          AND COALESCE(e."competanceDate", e."dueDate")::date BETWEEN w."winFrom" AND w."winTo"
      ) > 0`,
  },
  {
    rule: "DIR-DB-022",
    id: "installment-under-subcategory",
    description: "INSTALLMENT com categoria é filho de uma subcategoria CATEGORY; sem ela, só mês a mês e sem lançamento que valha",
    sql: `
      SELECT 'balance:' || b.id AS ref
      FROM "Balance" b LEFT JOIN "Balance" p ON p.id = b."parentId"
      WHERE b."balanceType" = 'INSTALLMENT'
        AND (p.id IS NULL OR p."balanceType" <> 'CATEGORY' OR p."parentId" IS NULL)
        AND (p.id IS NOT NULL
          OR EXISTS (
            SELECT 1 FROM "Movement" m JOIN "Entry" e ON e.id = m."entryId"
            WHERE m."balanceId" = b.id AND e."reversesEntryId" IS NULL
              AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id))
          OR EXISTS (
            SELECT 1 FROM "SettlementRule" sr JOIN "Balance" d ON d.id = sr."destinationBalanceId"
            WHERE sr."agreementId" = b.id AND d."balanceType" = 'CREDIT'))`,
  },
  {
    rule: "DIR-DB-024",
    id: "entry-sums-zero",
    description: "Entry com type != ADJUSTMENT tem 2+ Movements e soma zero, exceto o estorno de um ajuste, que o espelha",
    sql: `
      SELECT 'entry:' || e.id AS ref
      FROM "Entry" e LEFT JOIN "Movement" m ON m."entryId" = e.id
      WHERE e.type <> 'ADJUSTMENT'
        AND NOT EXISTS (SELECT 1 FROM "Entry" o WHERE o.id = e."reversesEntryId" AND o.type = 'ADJUSTMENT')
      GROUP BY e.id
      HAVING COUNT(m.id) < 2 OR COALESCE(SUM(m.amount), 0) <> 0`,
  },
  {
    rule: "DIR-DB-025",
    id: "direction-matches-sign",
    description: "Movement.direction (legado) coerente com o sinal de amount: + CREDIT, - DEBIT",
    sql: `
      SELECT 'movement:' || m.id AS ref
      FROM "Movement" m
      WHERE (m.amount > 0 AND m.direction <> 'CREDIT')
         OR (m.amount < 0 AND m.direction <> 'DEBIT')`,
  },
  {
    rule: "DIR-DB-028",
    id: "adjustment-single-movement",
    description: "Entry ADJUSTMENT tem exatamente 1 Movement",
    sql: `
      SELECT 'entry:' || e.id AS ref
      FROM "Entry" e LEFT JOIN "Movement" m ON m."entryId" = e.id
      WHERE e.type = 'ADJUSTMENT'
      GROUP BY e.id
      HAVING COUNT(m.id) <> 1`,
  },
  {
    rule: "DIR-DB-028",
    id: "zero-adjustment-is-waiver",
    description: "ADJUSTMENT de valor zero só existe como dispensa de ciclo: em conta PAYABLE ou RECEIVABLE com contrato que se repete",
    sql: `
      SELECT 'entry:' || e.id AS ref
      FROM "Entry" e
      JOIN "Movement" m ON m."entryId" = e.id
      JOIN "Balance" b ON b.id = m."balanceId"
      LEFT JOIN "Agreement" a ON a."balanceId" = b.id
      WHERE e.type = 'ADJUSTMENT' AND m.amount = 0
        AND (b."balanceType" NOT IN ('PAYABLE', 'RECEIVABLE') OR a.frequency IS NULL OR a.frequency = 'ONCE')`,
  },
  {
    rule: "DIR-DB-029",
    id: "reversal-links-original",
    description: "reversesEntryId preenchido se e somente se type = REVERSAL",
    sql: `
      SELECT 'entry:' || e.id AS ref
      FROM "Entry" e
      WHERE (e.type = 'REVERSAL') <> (e."reversesEntryId" IS NOT NULL)`,
  },
  {
    rule: "DIR-DB-029",
    id: "reversal-mirrors-original",
    description: "REVERSAL espelha a Entry original com sinais invertidos (por Balance)",
    sql: `
      SELECT DISTINCT 'entry:' || x."reversalId" AS ref
      FROM (
        SELECT r.id AS "reversalId", m."balanceId", SUM(m.amount) AS total
        FROM "Entry" r
        JOIN "Movement" m ON m."entryId" IN (r.id, r."reversesEntryId")
        WHERE r.type = 'REVERSAL'
        GROUP BY r.id, m."balanceId"
      ) x
      WHERE x.total <> 0`,
  },
  {
    rule: "DIR-DB-031",
    id: "competence-only-null-on-transfer",
    description: "competanceDate só é NULL em TRANSFER",
    sql: `
      SELECT 'entry:' || e.id AS ref
      FROM "Entry" e
      WHERE e."competanceDate" IS NULL AND e.type <> 'TRANSFER'`,
  },
  {
    rule: "DIR-DB-033",
    id: "friendship-two-edges",
    description: "Friendship tem 2 FriendshipEdge (OUTGOING e INCOMING) entre Parties distintas",
    sql: `
      SELECT 'friendship:' || f.id AS ref
      FROM "Friendship" f LEFT JOIN "FriendshipEdge" fe ON fe."friendshipId" = f.id
      GROUP BY f.id
      HAVING COUNT(fe.id) <> 2
          OR COUNT(DISTINCT fe."partyId") <> 2
          OR COUNT(*) FILTER (WHERE fe.direction = 'OUTGOING') <> 1`,
  },
  {
    rule: "DIR-DB-034",
    id: "attachment-confirmation",
    description: "Attachment CONFIRMED tem confirmedAt; PENDING não tem",
    sql: `
      SELECT 'attachment:' || a.id AS ref
      FROM "Attachment" a
      WHERE (a.status = 'CONFIRMED') <> (a."confirmedAt" IS NOT NULL)`,
  },
  {
    rule: "DIR-DB-036",
    id: "friendship-unique-pair",
    description: "No máximo um Friendship por par de Parties",
    sql: `
      SELECT 'pair:' || pair.a || '/' || pair.b AS ref
      FROM (
        SELECT f.id, MIN(fe."partyId") AS a, MAX(fe."partyId") AS b
        FROM "Friendship" f JOIN "FriendshipEdge" fe ON fe."friendshipId" = f.id
        GROUP BY f.id
      ) pair
      GROUP BY pair.a, pair.b
      HAVING COUNT(*) > 1`,
  },
  {
    rule: "DIR-DB-040",
    id: "commitment-has-agreement",
    description: "PAYABLE, RECEIVABLE e INSTALLMENT têm Agreement",
    sql: `
      SELECT 'balance:' || b.id AS ref
      FROM "Balance" b LEFT JOIN "Agreement" a ON a."balanceId" = b.id
      WHERE b."balanceType" IN ('PAYABLE', 'RECEIVABLE', 'INSTALLMENT') AND a."balanceId" IS NULL`,
  },
];
