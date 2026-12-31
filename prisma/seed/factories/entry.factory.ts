/**
 * Caminho único de escrita do razão no seed: só este arquivo cria `Entry` e `Movement`.
 */
import { EntryType, MovementDirection } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";

export interface MovementLine {
  balanceId: number;
  /** Centavos, assinado. */
  amount: number;
  direction: MovementDirection;
}

export interface EntryInput {
  description: string;
  type: EntryType;
  dueDate: Date;
  competanceDate: Date;
  reversesEntryId?: number;
  lines: MovementLine[];
}

export const debit = (balanceId: number, amount: number): MovementLine => ({
  balanceId,
  amount: -Math.abs(amount),
  direction: MovementDirection.DEBIT,
});

export const credit = (balanceId: number, amount: number): MovementLine => ({
  balanceId,
  amount: Math.abs(amount),
  direction: MovementDirection.CREDIT,
});

const move = (direction: MovementDirection, balanceId: number, amount: number) =>
  direction === MovementDirection.DEBIT ? debit(balanceId, amount) : credit(balanceId, amount);

const opposite = (direction: MovementDirection) =>
  direction === MovementDirection.DEBIT ? MovementDirection.CREDIT : MovementDirection.DEBIT;

/** Vencimento (padrão: agora) e competência (padrão: o vencimento) a partir de instantes ISO. */
export function entryDates(date?: string, competanceDate?: string) {
  const dueDate = date ? new Date(date) : new Date();
  return { dueDate, competanceDate: competanceDate ? new Date(competanceDate) : dueDate };
}

/**
 * `createdAt` é o dia do lançamento (agora, se ele for futuro): o histórico semeado passa por
 * registrado na época, e fica antes do arquivamento da conta (DIR-DB-011).
 */
export function buildEntry({ lines, ...entry }: EntryInput) {
  const createdAt = new Date(Math.min(entry.dueDate.getTime(), Date.now()));
  return { ...entry, createdAt, movements: { create: lines } };
}

export function createEntry(prisma: SeedPrisma, input: EntryInput) {
  return prisma.entry.create({ data: buildEntry(input) });
}

/** Lançamento num saldo, com contrapartida opcional (saldo inicial e ajuste não têm). */
export function createDirectEntry(
  prisma: SeedPrisma,
  input: {
    balanceId: number;
    counterpartBalanceId?: number;
    description: string;
    amount: number;
    direction: MovementDirection;
    type?: EntryType;
    date?: string;
    competanceDate?: string;
  }
) {
  const lines = [move(input.direction, input.balanceId, input.amount)];
  if (input.counterpartBalanceId) {
    lines.push(move(opposite(input.direction), input.counterpartBalanceId, input.amount));
  }

  return createEntry(prisma, {
    description: input.description,
    type: input.type ?? EntryType.DIRECT,
    ...entryDates(input.date, input.competanceDate),
    lines,
  });
}

/** Lançamento num saldo rateado entre várias categorias. */
export function createSplitEntry(
  prisma: SeedPrisma,
  input: {
    balanceId: number;
    splits: Array<{ categoryId: number; amount: number }>;
    description: string;
    direction: MovementDirection;
    type?: EntryType;
    date?: string;
    competanceDate?: string;
  }
) {
  const total = input.splits.reduce((sum, split) => sum + Math.abs(split.amount), 0);

  return createEntry(prisma, {
    description: input.description,
    type: input.type ?? EntryType.DIRECT,
    ...entryDates(input.date, input.competanceDate),
    lines: [
      move(input.direction, input.balanceId, total),
      ...input.splits.map((split) =>
        move(opposite(input.direction), split.categoryId, split.amount)
      ),
    ],
  });
}

export function createTransfer(
  prisma: SeedPrisma,
  input: {
    fromBalanceId: number;
    toBalanceId: number;
    description: string;
    amount: number;
    date?: string;
    /** Só na dívida que vai para o cartão: o dia comum ao ciclo e à fatura (DIR-DB-041). */
    competanceDate?: string;
  }
) {
  return createEntry(prisma, {
    description: input.description,
    type: EntryType.TRANSFER,
    ...entryDates(input.date, input.competanceDate),
    lines: [
      debit(input.fromBalanceId, input.amount),
      credit(input.toBalanceId, input.amount),
    ],
  });
}

/** Estorno: nova `Entry` REVERSAL com os sinais da original invertidos. */
export function reverseEntry(
  prisma: SeedPrisma,
  input: {
    originalEntryId: number;
    balanceId: number;
    counterpartBalanceId?: number;
    description: string;
    amount: number;
    originalDirection: MovementDirection;
    date?: string;
    competanceDate?: string;
  }
) {
  const lines = [move(opposite(input.originalDirection), input.balanceId, input.amount)];
  if (input.counterpartBalanceId) {
    lines.push(move(input.originalDirection, input.counterpartBalanceId, input.amount));
  }

  return createEntry(prisma, {
    description: input.description,
    type: EntryType.REVERSAL,
    reversesEntryId: input.originalEntryId,
    ...entryDates(input.date, input.competanceDate),
    lines,
  });
}
