import { describe, expect, it } from "vitest"
import { canCreate, filterOptions } from "./filter-options"

const options = [
  { id: 1, label: "Alimentação", keywords: ["Padaria"] },
  { id: 2, label: "Moradia", detail: "Água, Aluguel" },
]
const ids = (query: string) => filterOptions(options, query).map(({ id }) => id)

describe("filterOptions", () => {
  it("encontra sem acento, pelo nome, pelo detalhe e pelas outras palavras", () => {
    expect(ids("alimentacao")).toEqual([1])
    expect(ids("agua")).toEqual([2])
    expect(ids("padaria")).toEqual([1])
  })

  it("sem busca, traz tudo; sem resultado, nada", () => {
    expect(ids(" ")).toEqual([1, 2])
    expect(ids("xyz")).toEqual([])
  })
})

describe("canCreate", () => {
  it("só o que foi digitado e ainda não existe", () => {
    expect(canCreate(options, "Mora")).toBe(true)
    expect(canCreate(options, " moradia ")).toBe(false)
    expect(canCreate(options, " ")).toBe(false)
  })
})
