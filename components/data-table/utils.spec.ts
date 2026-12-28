import assert from "node:assert/strict"
import { describe, it } from "vitest"
import { diffRowSelection } from "./utils"

describe("diffRowSelection", () => {
  it("devolve só as linhas marcadas agora", () => {
    assert.deepEqual(diffRowSelection({ 0: true }, { 0: true, 2: true }), { added: ["2"], removed: [] })
  })

  it("devolve só as linhas desmarcadas agora", () => {
    assert.deepEqual(diffRowSelection({ 0: true, 1: true }, { 1: true }), { added: [], removed: ["0"] })
  })

  it("trata `false` como não marcada", () => {
    assert.deepEqual(diffRowSelection({ 0: false }, { 0: true, 1: false }), { added: ["0"], removed: [] })
  })
})
