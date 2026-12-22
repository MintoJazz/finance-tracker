import { describe, expect, it, vi } from "vitest";
import { makeRunInTransaction, type TransactionRunner } from "./run-in-transaction";

const client = { id: "tx" };
const db = {
  $transaction: (work: (c: unknown) => unknown) => work(client),
} as unknown as TransactionRunner;

describe("makeRunInTransaction", () => {
  it("entrega ao callback as funções ligadas ao cliente da transação", async () => {
    const bind = vi.fn((c: unknown) => ({ client: c }));
    const runInTransaction = makeRunInTransaction(bind, undefined, db);

    await expect(runInTransaction(async (tx) => tx.client)).resolves.toBe(client);
    expect(bind).toHaveBeenCalledWith(client);
  });

  it("repassa as opções de espera e prazo ao cliente", async () => {
    const $transaction = vi.fn((work: (c: unknown) => unknown) => work(client));
    const runInTransaction = makeRunInTransaction(() => ({}), { maxWait: 10_000, timeout: 30_000 }, {
      $transaction,
    } as unknown as TransactionRunner);

    await runInTransaction(async () => undefined);
    expect($transaction).toHaveBeenCalledWith(expect.any(Function), { maxWait: 10_000, timeout: 30_000 });
  });

  it("propaga o erro do callback, para a transação ser desfeita", async () => {
    const runInTransaction = makeRunInTransaction(() => ({}), undefined, db);

    await expect(
      runInTransaction(async () => {
        throw new Error("falhou");
      }),
    ).rejects.toThrow("falhou");
  });
});
