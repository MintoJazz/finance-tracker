/** Cobrança entre contextos: par RECEIVABLE/PAYABLE e os passos dela no razão. */
import { BalanceType, EntryType, SettlementMode } from "../../generated/prisma/enums";
import type { SeedPrisma } from "../types";
import { ensurePunctualAgreement } from "./agreement.factory";
import { createEntry, credit, debit, type MovementLine } from "./entry.factory";

export function buildClaimAccount(
  contextId: number,
  name: string,
  balanceType: BalanceType
) {
  return { contextId, name, balanceType, parentId: null };
}

export async function createClaimAccounts(
  prisma: SeedPrisma,
  input: { creditorContextId: number; debtorContextId: number; name: string }
) {
  const receivable = await prisma.balance.create({
    data: buildClaimAccount(
      input.creditorContextId,
      `${input.name} (A Receber)`,
      BalanceType.RECEIVABLE
    ),
  });
  const payable = await prisma.balance.create({
    data: buildClaimAccount(input.debtorContextId, `${input.name} (A Pagar)`, BalanceType.PAYABLE),
  });

  return { receivable, payable };
}

function createClaimEntry(
  prisma: SeedPrisma,
  type: EntryType,
  input: { description: string; date: string },
  lines: MovementLine[]
) {
  const date = new Date(input.date);
  return createEntry(prisma, {
    description: input.description,
    type,
    dueDate: date,
    competanceDate: date,
    lines,
  });
}

interface OpeningInput {
  amount: number;
  description: string;
  date: string;
  /** Como o credor registra o recebimento (DIR-DB-051). Padrão: `MANUAL`. */
  settlementMode?: SettlementMode;
}

/**
 * CLAIM_OPENING: ancora o RECEIVABLE em `parentId`, debita o PAYABLE contra ele e grava o vínculo
 * de baixa do PAYABLE do devedor para o RECEIVABLE do credor (DIR-DB-050).
 */
async function openClaim(
  prisma: SeedPrisma,
  input: OpeningInput & { payableId: number; receivableId: number; parentId: number }
) {
  const amount = Math.abs(input.amount);
  const date = new Date(input.date);

  await prisma.balance.update({
    where: { id: input.receivableId },
    data: { parentId: input.parentId },
  });
  await ensurePunctualAgreement(prisma, input.receivableId, amount, date);
  await ensurePunctualAgreement(prisma, input.payableId, amount, date);
  await prisma.settlementRule.create({
    data: {
      agreementId: input.payableId,
      destinationBalanceId: input.receivableId,
      mode: input.settlementMode ?? SettlementMode.MANUAL,
      effectiveFrom: date,
    },
  });

  return createClaimEntry(prisma, EntryType.CLAIM_OPENING, input, [
    debit(input.payableId, amount),
    credit(input.receivableId, amount),
  ]);
}

/** Abertura raiz: o RECEIVABLE aponta para a categoria de origem do credor. */
export function openRootClaim(
  prisma: SeedPrisma,
  { anchorCategoryId, ...input }: OpeningInput & {
    payableId: number;
    receivableId: number;
    anchorCategoryId: number;
  }
) {
  return openClaim(prisma, { ...input, parentId: anchorCategoryId });
}

/** Repasse ou rateio: o RECEIVABLE aponta para o PAYABLE que está sendo repassado. */
export function openChildClaim(
  prisma: SeedPrisma,
  input: OpeningInput & {
    childPayableId: number;
    childReceivableId: number;
    parentPayableId: number;
  }
) {
  return openClaim(prisma, {
    ...input,
    payableId: input.childPayableId,
    receivableId: input.childReceivableId,
    parentId: input.parentPayableId,
  });
}

/** Aceite pelo devedor: só estrutural, escolhe a categoria do PAYABLE. */
export function acceptClaim(
  prisma: SeedPrisma,
  input: { payableId: number; categoryDId: number }
) {
  return prisma.balance.update({
    where: { id: input.payableId },
    data: { parentId: input.categoryDId },
  });
}

/** CLAIM_PAYMENT: sai da carteira do devedor e abate o PAYABLE. */
export function payClaim(
  prisma: SeedPrisma,
  input: {
    walletDId: number;
    payableId: number;
    amount: number;
    description: string;
    date: string;
  }
) {
  return createClaimEntry(prisma, EntryType.CLAIM_PAYMENT, input, [
    debit(input.walletDId, input.amount),
    credit(input.payableId, input.amount),
  ]);
}

/**
 * CLAIM_RECEIPT: abate o RECEIVABLE na carteira do credor, alivia a categoria de origem
 * e onera a categoria de destino.
 */
export function receiveClaim(
  prisma: SeedPrisma,
  input: {
    receivableId: number;
    walletCId: number;
    amount: number;
    description: string;
    date: string;
    reliefCategory?: { categoryId: number; amount: number };
    onusCategory?: { categoryId: number; amount: number };
  }
) {
  const lines = [
    debit(input.receivableId, input.amount),
    credit(input.walletCId, input.amount),
  ];
  if (input.reliefCategory) {
    lines.push(debit(input.reliefCategory.categoryId, input.reliefCategory.amount));
  }
  if (input.onusCategory) {
    lines.push(credit(input.onusCategory.categoryId, input.onusCategory.amount));
  }

  return createClaimEntry(prisma, EntryType.CLAIM_RECEIPT, input, lines);
}
