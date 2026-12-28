import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { Filter } from "@/types/url-filters.types"
import { patchQuery, resolveFilters } from "./url-filters"

interface Values {
  q?: string
  color?: "RED" | "BLUE"
  min?: number
}

const icon = () => null
const FILTERS: Filter<Values>[] = [
  {
    name: "color",
    label: "Cor",
    icon,
    options: [
      { value: "RED", label: "Vermelho" },
      { value: "BLUE", label: "Azul" },
    ],
  },
  {
    name: "min",
    label: "Mínimo",
    icon,
    display: (value) => `A partir de ${value}`,
    children: () => null,
  },
]

describe("patchQuery", () => {
  it("grava, troca e tira só os parâmetros citados", () => {
    assert.equal(patchQuery("offset=2", { color: "RED" }), "offset=2&color=RED")
    assert.equal(
      patchQuery("offset=2&color=RED&q=luz", { color: undefined, q: "gás" }),
      "offset=2&q=g%C3%A1s"
    )
  })

  it("trata texto em branco como vazio e apara as pontas", () => {
    assert.equal(patchQuery("q=luz", { q: "   " }), "")
    assert.equal(patchQuery("q=luz", { q: "luz " }), "q=luz")
  })

  it("mantém zero e falso", () => {
    assert.equal(patchQuery("", { min: 0, open: false }), "min=0&open=false")
  })
})

describe("resolveFilters", () => {
  it("mostra o tipo sem filtro e o valor atual com filtro", () => {
    const texts = (values: Values) =>
      resolveFilters(FILTERS, values, () => {}).map((f) => [f.text, f.isActive])

    assert.deepEqual(texts({}), [
      ["Cor", false],
      ["Mínimo", false],
    ])
    assert.deepEqual(texts({ color: "BLUE", min: 0 }), [
      ["Azul", true],
      ["A partir de 0", true],
    ])
  })

  it("continua ativo quando o valor não está nas opções", () => {
    const [color] = resolveFilters(
      [{ name: "color", label: "Cor", icon, options: [] }] as Filter<Values>[],
      { color: "RED" },
      () => {}
    )
    assert.deepEqual([color.text, color.isActive], ["Cor", true])
  })

  it("avisa a mudança com o nome do filtro", () => {
    const calls: unknown[] = []
    const [color] = resolveFilters(FILTERS, {}, (...args) => calls.push(args))
    color.onChange("RED")
    color.onChange(undefined)
    assert.deepEqual(calls, [
      ["color", "RED"],
      ["color", undefined],
    ])
  })
})
