import type { prisma } from "@/lib/server/prisma";
import { createTimeline, type SeedTimeline } from "./utils/timeline";

export type SeedPrisma = typeof prisma;

export type SeedProfile = "base" | "dev" | "demo" | "test";

export const SEED_PROFILES: readonly SeedProfile[] = ["base", "dev", "demo", "test"];

/** Chave do `SeedContext`; `T` é o tipo do valor guardado e só existe em compilação. */
export type SeedKey<T> = string & { readonly __value?: T };

export interface SeedContext {
  readonly prisma: SeedPrisma;
  /** Hash da senha padrão, calculado uma vez por execução. */
  readonly passwordHash: string;
  /** Datas relativas ao dia da carga, o mesmo para todos os módulos. */
  readonly timeline: SeedTimeline;
  set<T>(key: SeedKey<T>, value: T): void;
  /** Lança erro se nenhum módulo executado gravou a chave. */
  get<T>(key: SeedKey<T>): T;
}

export interface SeedModule {
  /** kebab-case, único no registro. */
  name: string;
  profiles: SeedProfile[];
  dependsOn?: string[];
  run(ctx: SeedContext): Promise<void>;
}

export function createSeedContext(client: SeedPrisma, passwordHash: string): SeedContext {
  const store = new Map<string, unknown>();

  return {
    prisma: client,
    passwordHash,
    timeline: createTimeline(),
    set: (key, value) => {
      store.set(key, value);
    },
    get: <T>(key: SeedKey<T>): T => {
      if (!store.has(key)) {
        throw new Error(
          `SeedContext: chave "${key}" não encontrada. Declare em dependsOn o módulo que a produz.`
        );
      }
      return store.get(key) as T;
    },
  };
}
