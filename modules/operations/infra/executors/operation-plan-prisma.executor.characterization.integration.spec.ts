import assert from "node:assert/strict"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { cycleQueries } from "@/domain/cycles/infra/instances"
import { prisma } from "@/lib/server/prisma"
import type { Prisma } from "@/prisma/generated/prisma/client"
import { CARD_FIXTURE_USERS as USERS, CARD_FIXTURES as F } from "@/prisma/seed/presets/card-fixtures.preset"
import { success } from "@/types/result.types"
import type { OperationDraft } from "../../models/operation-input.schema"
import { ExecuteOperationUseCase } from "../../application/use-cases/execute-operation.use-case"
import { GetCardInvoiceOptionsUseCase } from "../../application/use-cases/get-card-invoice-options.usecase"
import { PrismaOperationPlanExecutor } from "./operation-plan-prisma.executor"

/**
 * Caracterização da execução (fase B de `.agents/backlog/operations/plan.md`): o que o caminho do
 * servidor grava em cada combinação, de ponta a ponta (schema composto, compilador, executor,
 * handlers), sobre o seed (`card-fixtures`). Descreve o comportamento atual, inclusive o estranho;
 * as estranhezas estão em `.agents/backlog/operations/architecture.md`.
 *
 * O executor abre a própria transação no `prisma` global. Para desfazer tudo no fim, o spec
 * redireciona `prisma.$transaction` para a transação do teste enquanto a operação roda; o resto
 * do cliente é o real.
 */

const holder = vi.hoisted(() => ({ tx: null as unknown }))

vi.mock("@/lib/server/prisma", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/prisma")>()
  const proxied = new Proxy(actual.prisma, {
    get(target, prop) {
      if (prop === "$transaction" && holder.tx) {
        return (work: (tx: unknown) => unknown) => work(holder.tx)
      }
      const value = Reflect.get(target, prop)
      return typeof value === "function" ? value.bind(target) : value
    },
  })
  return { ...actual, prisma: proxied }
})

class Rollback extends Error {}

/** Roda numa transação que sempre é desfeita: o banco é o de desenvolvimento. */
async function rolledBack(work: (tx: Prisma.TransactionClient) => Promise<void>) {
  try {
    await prisma.$transaction(
      async (tx) => {
        await work(tx)
        throw new Rollback()
      },
      { timeout: 60_000 }
    )
  } catch (error) {
    if (!(error instanceof Rollback)) throw error
  }
}

const fullAccess = { execute: async () => success({ canViewBalances: true, canManageBalances: true }) }
const useCase = new ExecuteOperationUseCase(fullAccess, new PrismaOperationPlanExecutor())

let session: { contextId: number; partyId: number }
let ids: { root: number; leaf: number; wallet: number; card: number }

beforeAll(async () => {
  const member = await prisma.contextMember.findFirstOrThrow({
    where: { party: { auth: { email: USERS.owner.email } } },
  })
  session = { contextId: member.contextId, partyId: member.partyId }
  const byName = async (name: string) =>
    (await prisma.balance.findFirstOrThrow({ where: { contextId: member.contextId, name } })).id
  ids = {
    root: await byName(F.category.root),
    leaf: await byName(F.category.leaf),
    wallet: await byName(F.wallet),
    card: await byName(F.idle.name),
  }
})
afterAll(() => prisma.$disconnect())

/** Executa a operação pelo use case, dentro da transação do teste. */
async function execute(tx: Prisma.TransactionClient, payload: Partial<OperationDraft>) {
  holder.tx = tx
  try {
    return await useCase.execute({ session, payload })
  } finally {
    holder.tx = null
  }
}

async function readEntry(tx: Prisma.TransactionClient, id: number) {
  const entry = await tx.entry.findUniqueOrThrow({ where: { id }, include: { movements: true } })
  return {
    description: entry.description,
    type: entry.type,
    reversesEntryId: entry.reversesEntryId,
    dueDate: entry.dueDate.toISOString(),
    competanceDate: entry.competanceDate?.toISOString() ?? null,
    movements: entry.movements
      .map(({ balanceId, amount, direction }) => ({ balanceId, amount, direction }))
      .sort((a, b) => a.amount - b.amount),
  }
}

const readBalance = (tx: Prisma.TransactionClient, id: number) =>
  tx.balance.findUniqueOrThrow({
    where: { id },
    select: { contextId: true, name: true, balanceType: true, parentId: true, appearance: { select: { icon: true, color: true } } },
  })

const base = (extra: Partial<NonNullable<OperationDraft["base"]>> = {}) => ({
  custodyBalanceId: ids.wallet,
  custodyType: "WALLET" as const,
  amount: 4590,
  dueDate: "2026-03-05",
  description: "  Padaria  ",
  categoryId: ids.root,
  subcategoryId: ids.leaf,
  ...extra,
})

const NOON = (day: string) => `${day}T12:00:00.000Z`

describe("lançamento em carteira", () => {
  it("pagar: uma entrada DIRECT, carteira negativa e subcategoria positiva, datas ao meio-dia UTC", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, { nature: "PAY", intents: [], base: base() })
      assert.ok(result.success, result.error)

      expect(Object.keys(result.data.nodes)).toEqual(["base.direct_entry"])
      expect(result.data.resolved).toEqual({
        mainEntryId: result.data.nodes["base.direct_entry"].id,
        custodyBalanceId: ids.wallet,
        categoryRootId: ids.root,
        counterpartBalanceId: ids.leaf,
      })
      expect(await readEntry(tx, result.data.resolved.mainEntryId!)).toEqual({
        description: "Padaria",
        type: "DIRECT",
        reversesEntryId: null,
        dueDate: NOON("2026-03-05"),
        competanceDate: NOON("2026-03-05"),
        movements: [
          { balanceId: ids.wallet, amount: -4590, direction: "DEBIT" },
          { balanceId: ids.leaf, amount: 4590, direction: "CREDIT" },
        ],
      })
    })
  })

  it("receber: os sinais e as direções se invertem", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, { nature: "RECEIVE", intents: [], base: base() })
      assert.ok(result.success, result.error)
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).movements).toEqual([
        { balanceId: ids.leaf, amount: -4590, direction: "DEBIT" },
        { balanceId: ids.wallet, amount: 4590, direction: "CREDIT" },
      ])
    })
  })

  it("a competência informada na base passa direto para a entrada", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, { nature: "PAY", intents: [], base: base({ competanceDate: "2026-04-01" }) })
      assert.ok(result.success, result.error)
      expect(await readEntry(tx, result.data.resolved.mainEntryId!)).toMatchObject({
        dueDate: NOON("2026-03-05"),
        competanceDate: NOON("2026-04-01"),
      })
    })
  })
})

describe("lançamento em cartão", () => {
  it("sem escolher fatura: competência igual ao vencimento informado", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: [],
        base: base({ custodyBalanceId: ids.card, custodyType: "CREDIT" }),
      })
      assert.ok(result.success, result.error)
      expect(await readEntry(tx, result.data.resolved.mainEntryId!)).toMatchObject({
        dueDate: NOON("2026-03-05"),
        competanceDate: NOON("2026-03-05"),
        movements: [
          { balanceId: ids.card, amount: -4590, direction: "DEBIT" },
          { balanceId: ids.leaf, amount: 4590, direction: "CREDIT" },
        ],
      })
    })
  })

  it("com a fatura escolhida: a competência é o início da fatura; o vencimento da fatura não é gravado", async () => {
    // A fatura que o seletor pré-escolhe: a que contém o vencimento informado (fecha dia 20, vence 28).
    const options = await new GetCardInvoiceOptionsUseCase(cycleQueries, fullAccess).execute({
      session,
      balanceId: ids.card,
      today: new Date(2026, 2, 5),
    })
    assert.ok(options.success, options.error)
    const chosen = options.data.find((o) => o.from <= "2026-03-05" && "2026-03-05" <= o.to)
    assert.ok(chosen, "o seed precisa de uma fatura que contenha 2026-03-05")
    expect([chosen.from, chosen.to, chosen.dueDate]).toEqual(["2026-02-21", "2026-03-20", "2026-03-28"])

    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CHOOSE_CARD_INVOICE"],
        base: base({ custodyBalanceId: ids.card, custodyType: "CREDIT", competanceDate: chosen.from }),
        CHOOSE_CARD_INVOICE: { from: chosen.from, to: chosen.to, dueDate: chosen.dueDate, label: chosen.label },
      })
      assert.ok(result.success, result.error)
      expect(await readEntry(tx, result.data.resolved.mainEntryId!)).toMatchObject({
        dueDate: NOON("2026-03-05"),
        competanceDate: NOON("2026-02-21"),
      })
    })
  })

  it("o servidor não confere a fatura: qualquer data ISO no início vira competência", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CHOOSE_CARD_INVOICE"],
        base: base({ custodyBalanceId: ids.card, custodyType: "CREDIT" }),
        CHOOSE_CARD_INVOICE: { from: "1999-01-07", to: "1999-01-08", dueDate: "1999-01-09", label: "inventada" },
      })
      assert.ok(result.success, result.error)
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).competanceDate).toBe(NOON("1999-01-07"))
    })
  })
})

describe("categoria e subcategoria criadas no caminho", () => {
  it("nova categoria + nova subcategoria: duas categorias com aparência e o lançamento na filha", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CREATE_CATEGORY", "CREATE_SUBCATEGORY"],
        base: base({ categoryId: null, subcategoryId: null }),
        CREATE_CATEGORY: { name: "  Pets ", color: "#10B981", icon: "Dog" },
        CREATE_SUBCATEGORY: { name: "Ração", color: "#10B981", icon: "Bone" },
      })
      assert.ok(result.success, result.error)

      const rootId = result.data.nodes["intent.create_category"].id
      const subId = result.data.nodes["intent.create_subcategory"].id
      expect(Object.keys(result.data.nodes)).toEqual([
        "intent.create_category",
        "intent.create_subcategory",
        "base.direct_entry",
      ])
      expect(result.data.resolved).toMatchObject({ categoryRootId: rootId, counterpartBalanceId: subId })
      expect(await readBalance(tx, rootId)).toEqual({
        contextId: session.contextId,
        name: "Pets",
        balanceType: "CATEGORY",
        parentId: null,
        appearance: { icon: "Dog", color: "#10B981" },
      })
      expect(await readBalance(tx, subId)).toEqual({
        contextId: session.contextId,
        name: "Ração",
        balanceType: "CATEGORY",
        parentId: rootId,
        appearance: { icon: "Bone", color: "#10B981" },
      })
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).movements).toEqual([
        { balanceId: ids.wallet, amount: -4590, direction: "DEBIT" },
        { balanceId: subId, amount: 4590, direction: "CREDIT" },
      ])
    })
  })

  it("nova subcategoria sob categoria existente: uma categoria filha e o lançamento nela", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CREATE_SUBCATEGORY"],
        base: base({ subcategoryId: null }),
        CREATE_SUBCATEGORY: { name: "Feira", color: "#F59E0B", icon: "Apple" },
      })
      assert.ok(result.success, result.error)

      const subId = result.data.nodes["intent.create_subcategory"].id
      expect(Object.keys(result.data.nodes)).toEqual(["intent.create_subcategory", "base.direct_entry"])
      expect(await readBalance(tx, subId)).toMatchObject({ name: "Feira", parentId: ids.root })
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).movements[1]).toEqual({
        balanceId: subId,
        amount: 4590,
        direction: "CREDIT",
      })
    })
  })

  it("só a nova categoria no payload: grava também uma \"Nova Subcategoria\" sem aparência", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CREATE_CATEGORY"],
        base: base({ categoryId: null, subcategoryId: null }),
        CREATE_CATEGORY: { name: "Pets", color: "#10B981", icon: "Dog" },
      })
      assert.ok(result.success, result.error)
      expect(await readBalance(tx, result.data.nodes["intent.create_subcategory"].id)).toMatchObject({
        name: "Nova Subcategoria",
        parentId: result.data.nodes["intent.create_category"].id,
        appearance: null,
      })
    })
  })

  it("nome repetido de categoria é aceito: nada impede duas raízes com o mesmo nome", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CREATE_CATEGORY", "CREATE_SUBCATEGORY"],
        base: base({ categoryId: null, subcategoryId: null }),
        CREATE_CATEGORY: { name: F.category.root },
        CREATE_SUBCATEGORY: { name: F.category.leaf },
      })
      assert.ok(result.success, result.error)
      expect(await tx.balance.count({ where: { contextId: session.contextId, name: F.category.root } })).toBe(2)
    })
  })
})

describe("o que o servidor aceita sem conferir", () => {
  it("só a categoria, sem subcategoria: o lançamento vai para a raiz", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, { nature: "PAY", intents: [], base: base({ subcategoryId: null }) })
      assert.ok(result.success, result.error)
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).movements[1]).toEqual({
        balanceId: ids.root,
        amount: 4590,
        direction: "CREDIT",
      })
    })
  })

  it("receber num cartão marcado como carteira: aceito, o cartão fica positivo", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "RECEIVE",
        intents: [],
        base: base({ custodyBalanceId: ids.card, custodyType: "WALLET" }),
      })
      assert.ok(result.success, result.error)
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).movements[1]).toEqual({
        balanceId: ids.card,
        amount: 4590,
        direction: "CREDIT",
      })
    })
  })

  it("um cartão no lugar da categoria: aceito, contrapartida de qualquer tipo de saldo do contexto", async () => {
    await rolledBack(async (tx) => {
      const result = await execute(tx, {
        nature: "PAY",
        intents: [],
        base: base({ categoryId: ids.card, subcategoryId: null }),
      })
      assert.ok(result.success, result.error)
      expect((await readEntry(tx, result.data.resolved.mainEntryId!)).movements).toEqual([
        { balanceId: ids.wallet, amount: -4590, direction: "DEBIT" },
        { balanceId: ids.card, amount: 4590, direction: "CREDIT" },
      ])
    })
  })
})

describe("recusas", () => {
  const rejects = async (payload: Partial<OperationDraft>, message: string, prepare?: (tx: Prisma.TransactionClient) => Promise<void>) => {
    await rolledBack(async (tx) => {
      await prepare?.(tx)
      const before = await tx.entry.count()
      const result = await execute(tx, payload)
      expect(result).toEqual({ success: false, error: message })
      expect(await tx.entry.count()).toBe(before)
    })
  }

  it("sem categoria", () =>
    rejects({ nature: "PAY", intents: [], base: base({ categoryId: null, subcategoryId: null }) }, "Selecione uma categoria"))

  it("recebimento com conta marcada como cartão", () =>
    rejects(
      { nature: "RECEIVE", intents: [], base: base({ custodyBalanceId: ids.card, custodyType: "CREDIT" }) },
      "Cartão de crédito não é permitido em operações de recebimento"
    ))

  it("fatura com conta marcada como carteira", () =>
    rejects(
      {
        nature: "PAY",
        intents: ["CHOOSE_CARD_INVOICE"],
        base: base(),
        CHOOSE_CARD_INVOICE: { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março" },
      },
      'A intenção "CHOOSE_CARD_INVOICE" não satisfaz a condição necessária dos dados atuais'
    ))

  it("fatia enviada sem a intenção na lista", () =>
    rejects(
      { nature: "PAY", intents: [], base: base(), CREATE_SUBCATEGORY: { name: "Solta" } },
      'A fatia "CREATE_SUBCATEGORY" não pode ser enviada sem estar listada em intents'
    ))

  it("subcategoria arquivada", () =>
    rejects(
      { nature: "PAY", intents: [], base: base() },
      "Categoria de contraparte não encontrada ou arquivada neste contexto.",
      async (tx) => {
        await tx.balance.update({ where: { id: ids.leaf }, data: { removedAt: new Date() } })
      }
    ))

  it("nova subcategoria sob categoria arquivada: o erro de domínio de categorias chega ao usuário", async () => {
    await rolledBack(async (tx) => {
      await tx.balance.update({ where: { id: ids.root }, data: { removedAt: new Date() } })
      const result = await execute(tx, {
        nature: "PAY",
        intents: ["CREATE_SUBCATEGORY"],
        base: base({ subcategoryId: null }),
        CREATE_SUBCATEGORY: { name: "Feira" },
      })
      assert.equal(result.success, false)
      expect(result.error).toMatch(/arquivad/i)
    })
  })
})
