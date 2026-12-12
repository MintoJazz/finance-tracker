import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { groupAdjacent } from "./group-adjacent"

describe("groupAdjacent", () => {
  it("junta itens vizinhos com a mesma chave, na ordem recebida", () => {
    const groups = groupAdjacent(
      [
        { id: 1, date: "2026-10-05" },
        { id: 2, date: "2026-10-04" },
        { id: 3, date: "2026-10-04" },
      ],
      (item) => item.date
    )

    assert.deepEqual(
      groups.map((g) => [g.key, g.items.map((i) => i.id)]),
      [
        ["2026-10-05", [1]],
        ["2026-10-04", [2, 3]],
      ]
    )
  })

  it("abre grupo novo quando a chave reaparece depois de outra", () => {
    const groups = groupAdjacent(["a", "b", "a"], (s) => s)
    assert.deepEqual(groups.map((g) => g.key), ["a", "b", "a"])
  })

  it("lista vazia não gera grupo", () => {
    assert.deepEqual(groupAdjacent([], String), [])
  })
})
