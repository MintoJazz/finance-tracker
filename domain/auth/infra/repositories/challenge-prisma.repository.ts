import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { Prisma } from "@/prisma/generated/prisma/client";
import { PendingSignupSchema, type AuthChallenge } from "../../models/challenge.schema";

/**
 * Pedidos de confirmação em aberto. Nada fora daqui sabe que eles moram no PostgreSQL: cada método é
 * uma operação atômica sobre um id, para dar lugar a uma versão em Redis trocando só o `instances.ts`.
 */
export class ChallengePrismaRepository {
  constructor(private readonly db: DbClient = prisma) {}

  save = async (challenge: AuthChallenge): Promise<void> => {
    await this.db.authChallenge.create({
      data: { ...challenge, payload: challenge.payload ?? Prisma.DbNull },
    });
  };

  findById = async (id: string): Promise<AuthChallenge | null> => {
    const raw = await this.db.authChallenge.findUnique({ where: { id }, omit: { attempts: true } });
    if (!raw) return null;
    return { ...raw, payload: PendingSignupSchema.safeParse(raw.payload).data ?? null };
  };

  /** Troca o código do pedido e zera as tentativas. `false` se o pedido não existe mais. */
  replaceCode = async (id: string, next: { codeHash: string; expiresAt: Date }): Promise<boolean> => {
    const { count } = await this.db.authChallenge.updateMany({ where: { id }, data: { ...next, attempts: 0 } });
    return count === 1;
  };

  /** Soma uma tentativa e devolve o total. `null` se o pedido não existe mais. */
  registerAttempt = async (id: string): Promise<number | null> => {
    const [row] = await this.db.authChallenge.updateManyAndReturn({
      where: { id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    return row?.attempts ?? null;
  };

  /** Apaga o pedido. Só uma chamada recebe `true`: é ela que pode seguir em frente. */
  consume = async (id: string): Promise<boolean> => {
    const { count } = await this.db.authChallenge.deleteMany({ where: { id } });
    return count === 1;
  };

  deleteExpiredBefore = async (date: Date): Promise<void> => {
    await this.db.authChallenge.deleteMany({ where: { expiresAt: { lt: date } } });
  };
}
