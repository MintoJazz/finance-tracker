import type { DbClient } from "@/lib/server/db-client";
import { keyedHash } from "@/lib/server/keyed-hash";
import { prisma } from "@/lib/server/prisma";
import type { AttemptRule } from "../../models/attempt.schema";

/** Guarda só o hash da chave: e-mail e endereço de quem tentou não ficam legíveis na tabela. */
const stored = (key: string) => keyedHash("attempt", key);

/** Contadores do limite de tentativas, com janela fixa. Mesma ideia de troca do `ChallengePrismaRepository`. */
export class AttemptPrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  /**
   * Conta uma tentativa em cada regra, em ordem, e para na primeira estourada. Devolve os segundos
   * até liberar, ou `null` se pode seguir.
   */
  registerAttempts = async (rules: AttemptRule[], now: Date): Promise<number | null> => {
    for (const rule of rules) {
      const { count, resetsAt } = await this.increment(rule, now);
      if (count > rule.limit) return Math.max(1, Math.ceil((resetsAt.getTime() - now.getTime()) / 1000));
    }
    return null;
  };

  clear = async (keys: string[]): Promise<void> => {
    await this.db.attemptCounter.deleteMany({ where: { key: { in: keys.map(stored) } } });
  };

  deleteExpiredBefore = async (date: Date): Promise<void> => {
    await this.db.attemptCounter.deleteMany({ where: { resetsAt: { lt: date } } });
  };

  /** Duas tentativas ao mesmo tempo nunca contam como uma: quem perde a criação volta e incrementa. */
  private increment = async (rule: AttemptRule, now: Date): Promise<{ count: number; resetsAt: Date }> => {
    const key = stored(rule.key);
    const resetsAt = new Date(now.getTime() + rule.windowSeconds * 1000);

    for (let round = 0; round < 5; round++) {
      const [open] = await this.db.attemptCounter.updateManyAndReturn({
        where: { key, resetsAt: { gt: now } },
        data: { count: { increment: 1 } },
        select: { count: true, resetsAt: true },
      });
      if (open) return open;

      await this.db.attemptCounter.deleteMany({ where: { key, resetsAt: { lte: now } } });
      const created = await this.db.attemptCounter.createMany({ data: [{ key, count: 1, resetsAt }], skipDuplicates: true });
      if (created.count === 1) return { count: 1, resetsAt };
    }
    throw new Error("Não foi possível contar a tentativa");
  };
}
