import { describe, expect, it } from "vitest"
import type { OperationDraft } from "../../models/operation-input.schema"
import { OPERATION_STEP_CATALOG } from "../intents/catalog"
import { compileOperationPlan } from "./compiler"

/**
 * Caracterização do compilador (fase B de `.agents/backlog/operations/plan.md`): o plano gerado
 * (nós, ponteiros, ordem) para cada combinação das intenções atuais. Descreve o comportamento atual,
 * inclusive o estranho; as estranhezas estão em `.agents/backlog/operations/architecture.md`.
 *
 * O compilador roda no servidor sem as opções (`lookups`): as condições que dependem delas
 * (ativação automática por categoria sem filhas, fatura por tipo da conta) usam só o rascunho.
 */

const WALLET = 1
const CARD = 2
const ROOT = 10
const SUB = 11

const compile = (draft: Partial<OperationDraft>) => compileOperationPlan(draft, OPERATION_STEP_CATALOG)

const base = (extra: Partial<NonNullable<OperationDraft["base"]>> = {}) => ({
  custodyBalanceId: WALLET,
  custodyType: "WALLET" as const,
  amount: 12345,
  dueDate: "2026-03-05",
  competanceDate: null,
  description: "  Mercado  ",
  categoryId: ROOT,
  subcategoryId: SUB,
  ...extra,
})

const existing = (id: number) => ({ kind: "existing", id })
const node = (nodeId: string) => ({ kind: "node", nodeId })

const entry = (extra: Record<string, unknown> = {}, dependsOn: string[] = []) => ({
  id: "base.direct_entry",
  source: "BASE",
  order: 4000,
  stepId: "base.amount",
  dependsOn,
  action: {
    type: "CREATE_DIRECT_ENTRY",
    nature: "PAY",
    custody: existing(WALLET),
    custodyType: "WALLET",
    counterpart: existing(SUB),
    amountCents: 12345,
    description: "Mercado",
    dueDate: "2026-03-05",
    competanceDate: null,
    ...extra,
  },
})

const createCategoryNode = (action: Record<string, unknown>) => ({
  id: "intent.create_category",
  source: "CREATE_CATEGORY",
  order: 5010,
  stepId: "intent.create_category.basics",
  dependsOn: [],
  action: { type: "CREATE_CATEGORY_BALANCE", parent: null, ...action },
})

const createSubcategoryNode = (action: Record<string, unknown>, dependsOn: string[] = []) => ({
  id: "intent.create_subcategory",
  source: "CREATE_SUBCATEGORY",
  order: 5110,
  stepId: "intent.create_subcategory.basics",
  dependsOn,
  action: { type: "CREATE_CATEGORY_BALANCE", ...action },
})

const invoice = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março/2026" }

describe("base, sem intenção", () => {
  it("um nó de lançamento da conta para a subcategoria, com descrição aparada", () => {
    expect(compile({ nature: "PAY", intents: [], base: base() })).toEqual({
      nodes: [entry()],
      pointers: {
        custody: existing(WALLET),
        categoryRoot: existing(ROOT),
        counterpart: existing(SUB),
        mainEntry: node("base.direct_entry"),
        extras: {},
      },
      activeIntents: [],
    })
  })

  it("sem subcategoria, a contrapartida é a própria categoria", () => {
    const plan = compile({ nature: "RECEIVE", intents: [], base: base({ subcategoryId: null }) })
    expect(plan.nodes).toEqual([entry({ nature: "RECEIVE", counterpart: existing(ROOT) })])
  })

  it("só a subcategoria, sem categoria: contrapartida é a subcategoria e não há raiz", () => {
    const plan = compile({ nature: "PAY", intents: [], base: base({ categoryId: null }) })
    expect(plan.pointers.categoryRoot).toBeNull()
    expect(plan.nodes).toEqual([entry()])
  })

  it("sem categoria nenhuma, o nó sai com contrapartida nula (quem barra é o handler)", () => {
    const plan = compile({ nature: "PAY", intents: [], base: base({ categoryId: null, subcategoryId: null }) })
    expect(plan.nodes).toEqual([entry({ counterpart: null })])
  })

  it("rascunho incompleto: natureza PAY, tipo WALLET, valor arredondado, textos vazios", () => {
    const plan = compile({ base: { amount: 12.6 } })
    expect(plan.nodes).toEqual([
      entry({
        custody: null,
        counterpart: null,
        amountCents: 13,
        description: "",
        dueDate: "",
      }),
    ])
  })

  it("a competência informada na base passa direto para o lançamento", () => {
    const plan = compile({ nature: "PAY", intents: [], base: base({ competanceDate: "2026-04-01" }) })
    expect(plan.nodes).toEqual([entry({ competanceDate: "2026-04-01" })])
  })
})

describe("nova subcategoria", () => {
  it("dois nós: cria a subcategoria sob a categoria existente e lança nela", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_SUBCATEGORY"],
      base: base({ subcategoryId: null }),
      CREATE_SUBCATEGORY: { name: "  Padaria ", color: "#F59E0B", icon: "Croissant" },
    })
    expect(plan.nodes).toEqual([
      createSubcategoryNode({ name: "Padaria", color: "#F59E0B", icon: "Croissant", parent: existing(ROOT) }),
      entry({ counterpart: node("intent.create_subcategory") }, ["intent.create_subcategory"]),
    ])
    expect(plan.pointers).toMatchObject({
      categoryRoot: existing(ROOT),
      counterpart: node("intent.create_subcategory"),
    })
  })

  it("a subcategoria escolhida antes é ignorada: a contrapartida vira o nó novo", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_SUBCATEGORY"],
      base: base(),
      CREATE_SUBCATEGORY: { name: "Padaria", color: null, icon: null },
    })
    expect(plan.pointers.counterpart).toEqual(node("intent.create_subcategory"))
  })

  it("nome em branco vira \"Nova Subcategoria\"; cor e ícone ausentes viram nulos", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_SUBCATEGORY"],
      base: base({ subcategoryId: null }),
      CREATE_SUBCATEGORY: { name: "   " },
    })
    expect(plan.nodes[0].action).toEqual({
      type: "CREATE_CATEGORY_BALANCE",
      name: "Nova Subcategoria",
      color: null,
      icon: null,
      parent: existing(ROOT),
    })
  })

  it("sem categoria (raiz nula), a intenção é descartada e o plano volta à base", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_SUBCATEGORY"],
      base: base({ categoryId: null, subcategoryId: null }),
      CREATE_SUBCATEGORY: { name: "Padaria" },
    })
    expect(plan.activeIntents).toEqual([])
    expect(plan.nodes).toEqual([entry({ counterpart: null })])
  })
})

describe("nova categoria", () => {
  it("três nós em cadeia: categoria → subcategoria → lançamento", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_CATEGORY", "CREATE_SUBCATEGORY"],
      base: base({ categoryId: null, subcategoryId: null }),
      CREATE_CATEGORY: { name: "Pets", color: "#10B981", icon: "Dog" },
      CREATE_SUBCATEGORY: { name: "Ração", color: "#10B981", icon: "Bone" },
    })
    expect(plan.activeIntents).toEqual(["CREATE_CATEGORY", "CREATE_SUBCATEGORY"])
    expect(plan.nodes).toEqual([
      createCategoryNode({ name: "Pets", color: "#10B981", icon: "Dog" }),
      createSubcategoryNode(
        { name: "Ração", color: "#10B981", icon: "Bone", parent: node("intent.create_category") },
        ["intent.create_category"]
      ),
      entry({ counterpart: node("intent.create_subcategory") }, ["intent.create_subcategory"]),
    ])
    expect(plan.pointers).toMatchObject({
      categoryRoot: node("intent.create_category"),
      counterpart: node("intent.create_subcategory"),
    })
  })

  it("só a nova categoria no rascunho: a nova subcategoria entra sozinha, sem fatia, como \"Nova Subcategoria\"", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_CATEGORY"],
      base: base({ categoryId: null, subcategoryId: null }),
      CREATE_CATEGORY: { name: "Pets", color: "#10B981", icon: "Dog" },
    })
    expect(plan.activeIntents).toEqual(["CREATE_CATEGORY", "CREATE_SUBCATEGORY"])
    expect(plan.nodes.map((n) => n.id)).toEqual([
      "intent.create_category",
      "intent.create_subcategory",
      "base.direct_entry",
    ])
    expect(plan.nodes[1].action).toEqual({
      type: "CREATE_CATEGORY_BALANCE",
      name: "Nova Subcategoria",
      color: null,
      icon: null,
      parent: node("intent.create_category"),
    })
  })

  it("a categoria existente esquecida no rascunho é substituída pelo nó novo", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CREATE_CATEGORY", "CREATE_SUBCATEGORY"],
      base: base(),
      CREATE_CATEGORY: { name: "Pets" },
      CREATE_SUBCATEGORY: { name: "Ração" },
    })
    expect(plan.pointers.categoryRoot).toEqual(node("intent.create_category"))
    expect(plan.nodes[0].action).toEqual({
      type: "CREATE_CATEGORY_BALANCE",
      name: "Pets",
      color: null,
      icon: null,
      parent: null,
    })
  })
})

describe("fatura do cartão", () => {
  it("não cria nó: o início da fatura escolhida vira a competência do lançamento", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE"],
      base: base({ custodyBalanceId: CARD, custodyType: "CREDIT" }),
      CHOOSE_CARD_INVOICE: invoice,
    })
    expect(plan.activeIntents).toEqual(["CHOOSE_CARD_INVOICE"])
    expect(plan.nodes).toEqual([
      entry({ custody: existing(CARD), custodyType: "CREDIT", competanceDate: invoice.from }),
    ])
  })

  it("o início da fatura vence a competência informada na base", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE"],
      base: base({ custodyBalanceId: CARD, custodyType: "CREDIT", competanceDate: "2026-01-01" }),
      CHOOSE_CARD_INVOICE: invoice,
    })
    expect(plan.nodes[0].action).toMatchObject({ competanceDate: invoice.from })
  })

  it("início da fatura fora do formato ISO é ignorado e a competência da base fica", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE"],
      base: base({ custodyBalanceId: CARD, custodyType: "CREDIT", competanceDate: "2026-01-01" }),
      CHOOSE_CARD_INVOICE: { ...invoice, from: "21/02/2026" },
    })
    expect(plan.nodes[0].action).toMatchObject({ competanceDate: "2026-01-01" })
  })

  it("conta marcada como carteira derruba a fatura (o servidor não consulta o tipo real)", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE"],
      base: base({ custodyBalanceId: CARD, custodyType: "WALLET" }),
      CHOOSE_CARD_INVOICE: invoice,
    })
    expect(plan.activeIntents).toEqual([])
    expect(plan.nodes).toEqual([entry({ custody: existing(CARD), competanceDate: null })])
  })

  it("só o tipo no rascunho conta: carteira marcada como cartão recebe a competência da fatura", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE"],
      base: base({ custodyType: "CREDIT" }),
      CHOOSE_CARD_INVOICE: invoice,
    })
    expect(plan.nodes).toEqual([entry({ custodyType: "CREDIT", competanceDate: invoice.from })])
  })
})

describe("combinações", () => {
  it("fatura + nova subcategoria", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE", "CREATE_SUBCATEGORY"],
      base: base({ custodyBalanceId: CARD, custodyType: "CREDIT", subcategoryId: null }),
      CHOOSE_CARD_INVOICE: invoice,
      CREATE_SUBCATEGORY: { name: "Padaria" },
    })
    expect(plan.activeIntents).toEqual(["CHOOSE_CARD_INVOICE", "CREATE_SUBCATEGORY"])
    expect(plan.nodes).toEqual([
      createSubcategoryNode({ name: "Padaria", color: null, icon: null, parent: existing(ROOT) }),
      entry({
        custody: existing(CARD),
        custodyType: "CREDIT",
        counterpart: node("intent.create_subcategory"),
        competanceDate: invoice.from,
      }, ["intent.create_subcategory"]),
    ])
  })

  it("fatura + nova categoria + nova subcategoria", () => {
    const plan = compile({
      nature: "PAY",
      intents: ["CHOOSE_CARD_INVOICE", "CREATE_CATEGORY", "CREATE_SUBCATEGORY"],
      base: base({ custodyBalanceId: CARD, custodyType: "CREDIT", categoryId: null, subcategoryId: null }),
      CHOOSE_CARD_INVOICE: invoice,
      CREATE_CATEGORY: { name: "Pets", color: "#10B981", icon: "Dog" },
      CREATE_SUBCATEGORY: { name: "Ração", color: "#10B981", icon: "Bone" },
    })
    expect(plan.nodes.map((n) => [n.id, n.dependsOn])).toEqual([
      ["intent.create_category", []],
      ["intent.create_subcategory", ["intent.create_category"]],
      ["base.direct_entry", ["intent.create_subcategory"]],
    ])
    expect(plan.nodes[2].action).toMatchObject({
      custody: existing(CARD),
      custodyType: "CREDIT",
      counterpart: node("intent.create_subcategory"),
      competanceDate: invoice.from,
    })
  })

  it("a ordem das intenções no rascunho não muda o plano", () => {
    const draft = {
      nature: "PAY" as const,
      base: base({ custodyBalanceId: CARD, custodyType: "CREDIT" as const, categoryId: null, subcategoryId: null }),
      CHOOSE_CARD_INVOICE: invoice,
      CREATE_CATEGORY: { name: "Pets" },
      CREATE_SUBCATEGORY: { name: "Ração" },
    }
    const a = compile({ ...draft, intents: ["CREATE_SUBCATEGORY", "CHOOSE_CARD_INVOICE", "CREATE_CATEGORY"] })
    const b = compile({ ...draft, intents: ["CHOOSE_CARD_INVOICE", "CREATE_CATEGORY", "CREATE_SUBCATEGORY"] })
    expect(a.nodes).toEqual(b.nodes)
    expect(a.pointers).toEqual(b.pointers)
  })
})
