import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { Action, ActionCatalog } from "@/types/actions.types"
import { resolveActionGroups, resolveActions } from "./resolve"

describe("resolveActions", () => {
  it("filtra ações com hidden booleano e funcional", () => {
    interface Ctx {
      archived: boolean
      canEdit: boolean
    }
    const actions: Action<Ctx>[] = [
      { id: "static-hidden", label: "Oculta", hidden: true },
      { id: "edit", label: "Editar", hidden: (ctx) => !ctx.canEdit },
      { id: "archive", label: "Arquivar", hidden: (ctx) => ctx.archived },
    ]

    const resolved = resolveActions(actions, { archived: true, canEdit: true })
    assert.deepEqual(
      resolved.map((a) => a.id),
      ["edit"]
    )
  })

  it("avalia active e count contra o contexto", () => {
    interface Ctx {
      isOpen: boolean
      total: number
    }
    const actions: Action<Ctx>[] = [
      { id: "simulate", label: "Simulação", active: (ctx) => ctx.isOpen, count: (ctx) => ctx.total },
      { id: "plain", label: "Outra" },
    ]

    const [simulate, plain] = resolveActions(actions, { isOpen: true, total: 2 })
    assert.equal(simulate.active, true)
    assert.equal(simulate.count, 2)
    assert.equal(plain.active, undefined)
    assert.equal(plain.count, undefined)
  })

  it("avalia disabled, href dinâmico e preserva metadados", () => {
    interface Ctx {
      id: string
      active: boolean
    }
    const actions: Action<Ctx>[] = [
      {
        id: "pay-invoice",
        globalId: "pay",
        label: "Pagar fatura",
        href: (ctx) => `/operations/create?cardId=${ctx.id}`,
        disabled: (ctx) => !ctx.active,
        featured: true,
        tone: "negative",
        separatorBefore: true,
      },
    ]

    const [action] = resolveActions(actions, { id: "card-1", active: true })
    assert.equal(action.id, "pay-invoice")
    assert.equal(action.globalId, "pay")
    assert.equal(action.href, "/operations/create?cardId=card-1")
    assert.equal(action.disabled, false)
    assert.equal(action.featured, true)
    assert.equal(action.tone, "negative")
    assert.equal(action.separatorBefore, true)

    const [disabled] = resolveActions(actions, { id: "card-1", active: false })
    assert.equal(disabled.disabled, true)
    assert.equal(disabled.href, undefined, "link desabilitado continuaria clicável")
  })

  it("aceita ActionCatalog (Record) além de arrays", () => {
    const catalog: ActionCatalog<{ onCreate: () => void }> = {
      create: {
        id: "new",
        label: "Novo",
        onClick: (ctx) => ctx.onCreate(),
      },
      archived: {
        id: "archived",
        label: "Arquivados",
        href: "/archived",
      },
    }

    let called = false
    const resolved = resolveActions(catalog, {
      onCreate: () => {
        called = true
      },
    })

    assert.equal(resolved.length, 2)
    resolved[0].onClick?.()
    assert.equal(called, true)
  })

  it("lê o contexto mais recente via contextRef ao executar onClick", () => {
    const calls: string[] = []
    const actions: Action<{ tag: string }>[] = [
      {
        id: "ping",
        label: "Ping",
        onClick: (ctx) => {
          calls.push(ctx.tag)
        },
      },
    ]

    const contextRef = { current: { tag: "v1" } }
    const [resolved] = resolveActions(actions, contextRef.current, { contextRef })

    contextRef.current = { tag: "v2" }
    resolved.onClick?.()

    assert.deepEqual(calls, ["v2"])
  })

  it("descarta grupos vazios em resolveActionGroups", () => {
    const groups: Action<void>[][] = [
      [{ id: "a", label: "A", hidden: true }],
      [{ id: "b", label: "B" }],
    ]

    const resolved = resolveActionGroups(groups, undefined)
    assert.equal(resolved.length, 1)
    assert.equal(resolved[0][0].id, "b")
  })
})
