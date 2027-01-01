import { describe, expect, it } from "vitest"
import { filterGroups } from "./filter-groups"

const groups = [
  { label: "Alimentação", items: [{ id: 1, label: "Padaria" }, { id: 2, label: "Delivery" }] },
  { label: "Moradia", items: [{ id: 3, label: "Água" }] },
]
const ids = (query: string) => filterGroups(groups, query).flatMap(({ items }) => items.map(({ id }) => id))

describe("filterGroups", () => {
  it("encontra sem acento, pelo nome e pelo grupo", () => {
    expect(ids("agua")).toEqual([3])
    expect(ids("alimentacao")).toEqual([1, 2])
  })

  it("sem busca, traz tudo; sem resultado, nenhum grupo", () => {
    expect(ids("")).toEqual([1, 2, 3])
    expect(filterGroups(groups, "xyz")).toEqual([])
  })
})
