import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { WalletSummary } from "@/modules/wallets/models/wallet.schema"
import type { CardSummary } from "@/modules/cards/models/card.schema"
import { CustodyOptionSchema } from "../../models/operation-options.schema"
import { CustodyOptionsService } from "./custody-options.service"

const wallet: WalletSummary = {
  id: 1,
  name: "Nubank",
  icon: null,
  color: null,
  amount: -4500,
  lastActivityAt: null,
  isArchived: false,
}

const card: CardSummary = {
  id: 2,
  name: "Elo",
  icon: "CreditCard",
  color: "#8B5CF6",
  limit: 100000,
  usedLimit: 30000,
  availableLimit: 70000,
  closingDay: 3,
  dueDay: 10,
  lastActivityAt: null,
  isArchived: false,
}

function makeService(calls: number[] = []) {
  return new CustodyOptionsService(
    { listActiveWallets: async (id) => (calls.push(id), [wallet]) },
    { listActiveCards: async (id) => (calls.push(id), [card]) }
  )
}

describe("CustodyOptionsService", () => {
  it("junta carteiras e cartões por nome, com o valor pronto de cada módulo", async () => {
    const options = await makeService().listCustodyOptions(10)

    assert.deepEqual(
      options.map((o) => [o.id, o.type, o.balanceCents]),
      [
        [2, "CREDIT", 70000],
        [1, "WALLET", -4500],
      ]
    )
    for (const option of options) assert.ok(CustodyOptionSchema.safeParse(option).success)
  })

  it("não consulta nada sem um contexto válido", async () => {
    const calls: number[] = []
    const service = makeService(calls)

    for (const id of [0, -5, undefined]) assert.deepEqual(await service.listCustodyOptions(id), [])
    assert.deepEqual(calls, [])
  })
})
