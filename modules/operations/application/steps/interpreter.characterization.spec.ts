import { describe, expect, it } from "vitest"
import type { OperationDraft, OperationIntentKey } from "../../models/operation-input.schema"
import type { OperationSeed } from "../../models/operation-seed.schema"
import { OPERATION_STEP_CATALOG } from "../intents/catalog"
import type { OperationLookupData } from "../summary/types"
import { availableIntents, offeredIntentsForStep, resolveSteps, sanitizeActiveIntents } from "./interpreter"

/**
 * Caracterização do interpretador (fase B de `.agents/backlog/operations/plan.md`).
 * Descreve o comportamento atual, inclusive o estranho, para proteger o redesenho: um teste que
 * quebra aqui é uma mudança de comportamento, não um bug do teste. As estranhezas estão anotadas
 * em `.agents/backlog/operations/architecture.md` ("Comportamento atual que parece estranho").
 */

const WALLET = 1
const CARD = 2
const WITH_SUBS = 10
const SUB_OF_10 = 11
const NO_SUBS = 20

const LOOKUPS: OperationLookupData = {
  custodies: [
    { id: WALLET, name: "Carteira", icon: null, color: null, type: "WALLET", subtitle: "Carteira", balanceCents: 0 },
    { id: CARD, name: "Cartão", icon: null, color: null, type: "CREDIT", subtitle: "Cartão de crédito", balanceCents: 0 },
  ],
  categories: [
    { id: WITH_SUBS, name: "Com filhas", icon: null, color: null },
    { id: NO_SUBS, name: "Sem filhas", icon: null, color: null },
  ],
  subcategories: [{ id: SUB_OF_10, name: "Filha", icon: null, color: null, parentId: WITH_SUBS, parentName: "Com filhas" }],
}

const CC: OperationIntentKey = "CREATE_CATEGORY"
const CS: OperationIntentKey = "CREATE_SUBCATEGORY"
const CI: OperationIntentKey = "CHOOSE_CARD_INVOICE"

interface FlowInput {
  intents?: OperationIntentKey[]
  base?: OperationDraft["base"]
  nature?: OperationDraft["nature"]
  seed?: OperationSeed
  lookups?: OperationLookupData | null
}

/** O que o assistente calcula a cada mudança do rascunho (`context.tsx`). */
function flow({ intents = [], base = {}, nature = "PAY", seed = { nature: "PAY" }, lookups = LOOKUPS }: FlowInput) {
  const lk = lookups ?? undefined
  const draft: Partial<OperationDraft> = { nature, intents, base }
  const active = sanitizeActiveIntents(intents, OPERATION_STEP_CATALOG, draft, lk)
  const steps = resolveSteps({ nature, intents: active, seed, data: draft, lookups: lk }, OPERATION_STEP_CATALOG)
  const offers: Record<string, string[]> = {}
  for (const step of steps) {
    const keys = offeredIntentsForStep(active, OPERATION_STEP_CATALOG, step.id, draft, lk).map((d) => d.key)
    if (keys.length > 0) offers[step.id] = keys
  }
  const available = availableIntents(active, OPERATION_STEP_CATALOG, { data: draft, lookups: lk })
  return { active, steps: steps.map((s) => s.id), offers, available }
}

const walletWithSub = { custodyBalanceId: WALLET, custodyType: "WALLET", categoryId: WITH_SUBS, subcategoryId: SUB_OF_10 } as const
const cardWithSub = { custodyBalanceId: CARD, custodyType: "CREDIT", categoryId: WITH_SUBS, subcategoryId: SUB_OF_10 } as const

const CREATE_CATEGORY_STEPS = ["intent.create_category.basics", "intent.create_category.color", "intent.create_category.icon"]
const CREATE_SUBCATEGORY_STEPS = [
  "intent.create_subcategory.basics",
  "intent.create_subcategory.color",
  "intent.create_subcategory.icon",
]

describe("catálogo atual", () => {
  it("tem sete passos base e três intenções, nesta ordem", () => {
    expect(OPERATION_STEP_CATALOG.base.map((s) => [s.id, s.order])).toEqual([
      ["base.entry", 1000],
      ["base.details", 2000],
      ["base.custody", 3000],
      ["base.amount", 4000],
      ["base.category", 5000],
      ["base.subcategory", 5100],
      ["base.review", 9000],
    ])
    expect(Object.keys(OPERATION_STEP_CATALOG.intents)).toEqual([CC, CS, CI])
  })

  it("declara passos, remoções, ofertas e compatibilidade de cada intenção", () => {
    const summary = Object.fromEntries(
      Object.entries(OPERATION_STEP_CATALOG.intents).map(([key, def]) => [
        key,
        {
          addSteps: def!.addSteps.map((s) => [s.id, s.order]),
          removeSteps: def!.removeSteps,
          offerAt: def!.offer?.at,
          hasOfferWhen: Boolean(def!.offer?.when),
          hasAutoActivate: Boolean(def!.autoActivateWhen),
          excludes: def!.excludes,
          requires: def!.requires,
          implies: def!.implies ?? [],
        },
      ])
    )
    expect(summary).toEqual({
      CREATE_CATEGORY: {
        addSteps: [
          ["intent.create_category.basics", 5010],
          ["intent.create_category.color", 5020],
          ["intent.create_category.icon", 5030],
        ],
        removeSteps: ["base.category"],
        offerAt: ["base.category", ...CREATE_CATEGORY_STEPS],
        hasOfferWhen: false,
        hasAutoActivate: false,
        excludes: [],
        requires: [],
        implies: [],
      },
      CREATE_SUBCATEGORY: {
        addSteps: [
          ["intent.create_subcategory.basics", 5110],
          ["intent.create_subcategory.color", 5120],
          ["intent.create_subcategory.icon", 5130],
        ],
        removeSteps: ["base.subcategory"],
        offerAt: ["base.subcategory", ...CREATE_SUBCATEGORY_STEPS],
        hasOfferWhen: true,
        hasAutoActivate: true,
        excludes: [],
        requires: [],
        implies: [],
      },
      CHOOSE_CARD_INVOICE: {
        addSteps: [["intent.choose_card_invoice", 3100]],
        removeSteps: [],
        offerAt: ["base.custody", "intent.choose_card_invoice", "base.amount"],
        hasOfferWhen: true,
        hasAutoActivate: false,
        excludes: [],
        requires: [],
        implies: [],
      },
    })
  })
})

describe("base, sem intenção", () => {
  it("carteira com categoria e subcategoria: seis passos e só as ofertas de categoria", () => {
    expect(flow({ base: walletWithSub })).toEqual({
      active: [],
      steps: ["base.details", "base.custody", "base.amount", "base.category", "base.subcategory", "base.review"],
      offers: { "base.category": [CC], "base.subcategory": [CS] },
      available: [CC, CS],
    })
  })

  it("sem natureza no seed, o passo de natureza aparece, mesmo com a natureza já no rascunho", () => {
    expect(flow({ base: walletWithSub, seed: {} }).steps).toEqual([
      "base.entry",
      "base.details",
      "base.custody",
      "base.amount",
      "base.category",
      "base.subcategory",
      "base.review",
    ])
  })

  it("sem categoria escolhida, o passo de subcategoria some e a nova subcategoria não é oferecida", () => {
    expect(flow({ base: { custodyBalanceId: WALLET, custodyType: "WALLET" } })).toEqual({
      active: [],
      steps: ["base.details", "base.custody", "base.amount", "base.category", "base.review"],
      offers: { "base.category": [CC] },
      available: [CC],
    })
  })

  it("só a subcategoria no rascunho (sem categoria): o passo de subcategoria também some", () => {
    expect(flow({ base: { custodyBalanceId: WALLET, subcategoryId: SUB_OF_10 } }).steps).toEqual([
      "base.details",
      "base.custody",
      "base.amount",
      "base.category",
      "base.review",
    ])
  })

  it("cartão: a fatura é oferecida na conta e no valor, mas o passo dela só entra se ativada", () => {
    expect(flow({ base: cardWithSub })).toEqual({
      active: [],
      steps: ["base.details", "base.custody", "base.amount", "base.category", "base.subcategory", "base.review"],
      offers: { "base.custody": [CI], "base.amount": [CI], "base.category": [CC], "base.subcategory": [CS] },
      available: [CC, CS, CI],
    })
  })
})

describe("ativação automática da nova subcategoria", () => {
  it("categoria existente sem filhas: ativa sozinha e troca o passo de subcategoria pelos três de criação", () => {
    expect(flow({ base: { ...walletWithSub, categoryId: NO_SUBS, subcategoryId: null } })).toEqual({
      active: [CS],
      steps: ["base.details", "base.custody", "base.amount", "base.category", ...CREATE_SUBCATEGORY_STEPS, "base.review"],
      offers: {
        "base.category": [CC],
        "intent.create_subcategory.basics": [CS],
        "intent.create_subcategory.color": [CS],
        "intent.create_subcategory.icon": [CS],
      },
      available: [CC],
    })
  })

  it("sem as opções carregadas (como no servidor), não ativa: o passo de subcategoria fica", () => {
    const result = flow({ base: { ...walletWithSub, categoryId: NO_SUBS, subcategoryId: null }, lookups: null })
    expect(result.active).toEqual([])
    expect(result.steps).toContain("base.subcategory")
  })

  it("categoria com filhas: não ativa", () => {
    expect(flow({ base: walletWithSub }).active).toEqual([])
  })

  it("não dá para desligar enquanto a categoria não tiver filhas: a sanitização ativa de novo", () => {
    const base = { ...walletWithSub, categoryId: NO_SUBS, subcategoryId: null }
    expect(sanitizeActiveIntents([], OPERATION_STEP_CATALOG, { nature: "PAY", base }, LOOKUPS)).toEqual([CS])
  })
})

describe("nova categoria", () => {
  it("ativar a nova categoria ativa a nova subcategoria e troca os dois passos de escolha por seis de criação", () => {
    expect(flow({ intents: [CC], base: { custodyBalanceId: WALLET, custodyType: "WALLET" } })).toEqual({
      active: [CC, CS],
      steps: [
        "base.details",
        "base.custody",
        "base.amount",
        ...CREATE_CATEGORY_STEPS,
        ...CREATE_SUBCATEGORY_STEPS,
        "base.review",
      ],
      offers: {
        "intent.create_category.basics": [CC],
        "intent.create_category.color": [CC],
        "intent.create_category.icon": [CC],
        "intent.create_subcategory.basics": [CS],
        "intent.create_subcategory.color": [CS],
        "intent.create_subcategory.icon": [CS],
      },
      available: [],
    })
  })

  it("ativa a nova subcategoria mesmo sem as opções carregadas (a raiz é um nó do plano)", () => {
    expect(sanitizeActiveIntents([CC], OPERATION_STEP_CATALOG, { nature: "PAY", base: {} })).toEqual([CC, CS])
  })

  it("com a nova categoria ativa, desligar a nova subcategoria não tem efeito", () => {
    expect(sanitizeActiveIntents([CC], OPERATION_STEP_CATALOG, { nature: "PAY", base: {} }, LOOKUPS)).toEqual([CC, CS])
  })

  it("uma categoria existente esquecida no rascunho não muda o fluxo da nova categoria", () => {
    expect(flow({ intents: [CC], base: walletWithSub }).steps).toEqual(
      flow({ intents: [CC], base: { custodyBalanceId: WALLET, custodyType: "WALLET" } }).steps
    )
  })
})

describe("fatura do cartão", () => {
  it("ativada com cartão: o passo da fatura entra entre a conta e o valor", () => {
    expect(flow({ intents: [CI], base: cardWithSub })).toEqual({
      active: [CI],
      steps: [
        "base.details",
        "base.custody",
        "intent.choose_card_invoice",
        "base.amount",
        "base.category",
        "base.subcategory",
        "base.review",
      ],
      offers: {
        "base.custody": [CI],
        "intent.choose_card_invoice": [CI],
        "base.amount": [CI],
        "base.category": [CC],
        "base.subcategory": [CS],
      },
      available: [CC, CS],
    })
  })

  it("trocar para carteira revoga a fatura", () => {
    expect(flow({ intents: [CI], base: walletWithSub }).active).toEqual([])
  })

  it("o tipo da conta no rascunho decide antes das opções: cartão marcado como carteira só vale com as opções", () => {
    const lying = { ...cardWithSub, custodyType: "WALLET" } as const
    expect(flow({ intents: [CI], base: lying }).active).toEqual([CI])
    expect(flow({ intents: [CI], base: lying, lookups: null }).active).toEqual([])
  })

  it("carteira marcada como cartão mantém a fatura, com ou sem as opções", () => {
    const lying = { ...walletWithSub, custodyType: "CREDIT" } as const
    expect(flow({ intents: [CI], base: lying }).active).toEqual([CI])
    expect(flow({ intents: [CI], base: lying, lookups: null }).active).toEqual([CI])
  })

  it("não depende da natureza: recebimento no cartão também oferece a fatura (a recusa vem só na validação)", () => {
    expect(flow({ base: cardWithSub, nature: "RECEIVE", seed: { nature: "RECEIVE" } }).offers["base.custody"]).toEqual([CI])
  })
})

describe("combinações", () => {
  it("fatura + nova subcategoria (categoria existente sem filhas)", () => {
    expect(flow({ intents: [CI], base: { ...cardWithSub, categoryId: NO_SUBS, subcategoryId: null } })).toEqual({
      active: [CI, CS],
      steps: [
        "base.details",
        "base.custody",
        "intent.choose_card_invoice",
        "base.amount",
        "base.category",
        ...CREATE_SUBCATEGORY_STEPS,
        "base.review",
      ],
      offers: {
        "base.custody": [CI],
        "intent.choose_card_invoice": [CI],
        "base.amount": [CI],
        "base.category": [CC],
        "intent.create_subcategory.basics": [CS],
        "intent.create_subcategory.color": [CS],
        "intent.create_subcategory.icon": [CS],
      },
      available: [CC],
    })
  })

  it("fatura + nova categoria (+ nova subcategoria automática)", () => {
    expect(flow({ intents: [CI, CC], base: { custodyBalanceId: CARD, custodyType: "CREDIT" } })).toEqual({
      active: [CI, CC, CS],
      steps: [
        "base.details",
        "base.custody",
        "intent.choose_card_invoice",
        "base.amount",
        ...CREATE_CATEGORY_STEPS,
        ...CREATE_SUBCATEGORY_STEPS,
        "base.review",
      ],
      offers: {
        "base.custody": [CI],
        "intent.choose_card_invoice": [CI],
        "base.amount": [CI],
        "intent.create_category.basics": [CC],
        "intent.create_category.color": [CC],
        "intent.create_category.icon": [CC],
        "intent.create_subcategory.basics": [CS],
        "intent.create_subcategory.color": [CS],
        "intent.create_subcategory.icon": [CS],
      },
      available: [],
    })
  })

  it("intenção desconhecida e repetida são descartadas pela sanitização", () => {
    expect(
      sanitizeActiveIntents(
        [CI, CI, "OUTRA" as OperationIntentKey],
        OPERATION_STEP_CATALOG,
        { nature: "PAY", base: cardWithSub },
        LOOKUPS
      )
    ).toEqual([CI])
  })
})
