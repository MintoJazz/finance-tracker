/** Pedidos de código e contadores contra o PostgreSQL real, com chamadas simultâneas (DIR-TEST-003). */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { AuthChallenge } from "../../models/challenge.schema";
import { attemptRepository, challengeRepository } from "../instances";

const PREFIX = "spec-auth-challenge";
const now = new Date("2027-01-02T12:00:00Z");
const challenge: AuthChallenge = {
  id: `${PREFIX}-1`,
  purpose: "SIGNUP",
  email: `${PREFIX}@teste.com`,
  codeHash: "h",
  isDecoy: false,
  payload: { name: "Ana", passwordHash: "hash" },
  createdAt: now,
  expiresAt: new Date("2027-01-02T12:10:00Z"),
};
const rule = { key: PREFIX, limit: 5, windowSeconds: 900 };
const times = <T>(count: number, work: () => Promise<T>) => Promise.all(Array.from({ length: count }, work));

beforeAll(() => void vi.stubEnv("JWT_SECRET", "s".repeat(48)));
afterEach(async () => {
  await prisma.authChallenge.deleteMany({ where: { id: { startsWith: PREFIX } } });
  await attemptRepository.clear([rule.key]);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await prisma.$disconnect();
});

describe("pedidos de código", () => {
  it("devolve o que foi guardado, com e sem dados do cadastro", async () => {
    await challengeRepository.save(challenge);
    await challengeRepository.save({ ...challenge, id: `${PREFIX}-2`, payload: null });

    expect(await challengeRepository.findById(challenge.id)).toEqual(challenge);
    expect((await challengeRepository.findById(`${PREFIX}-2`))?.payload).toBeNull();
    expect(await challengeRepository.findById(`${PREFIX}-3`)).toBeNull();
  });

  it("conta cada tentativa simultânea uma vez, e o código novo zera a conta", async () => {
    await challengeRepository.save(challenge);

    const counts = await times(8, () => challengeRepository.registerAttempt(challenge.id));
    expect(counts.toSorted()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    expect(await challengeRepository.replaceCode(challenge.id, { codeHash: "novo", expiresAt: now })).toBe(true);
    expect(await challengeRepository.registerAttempt(challenge.id)).toBe(1);
  });

  it("só uma chamada simultânea consegue usar o pedido", async () => {
    await challengeRepository.save(challenge);

    const used = await times(8, () => challengeRepository.consume(challenge.id));

    expect(used.filter(Boolean)).toHaveLength(1);
    expect(await challengeRepository.registerAttempt(challenge.id)).toBeNull();
    expect(await challengeRepository.replaceCode(challenge.id, { codeHash: "x", expiresAt: now })).toBe(false);
  });
});

describe("limite de tentativas", () => {
  it("com 20 pedidos ao mesmo tempo, só 5 passam", async () => {
    const waits = await times(20, () => attemptRepository.registerAttempts([rule], now));

    expect(waits.filter((wait) => wait === null)).toHaveLength(5);
    expect(new Set(waits)).toEqual(new Set([null, 900]));
  });

  it("diz quanto falta e libera quando a janela acaba", async () => {
    await times(5, () => attemptRepository.registerAttempts([rule], now));

    expect(await attemptRepository.registerAttempts([rule], new Date("2027-01-02T12:01:00Z"))).toBe(840);
    expect(await attemptRepository.registerAttempts([rule], new Date("2027-01-02T12:15:00Z"))).toBeNull();
  });

  it("não guarda a chave legível", async () => {
    await attemptRepository.registerAttempts([rule], now);

    expect(await prisma.attemptCounter.findUnique({ where: { key: rule.key } })).toBeNull();
  });
});
