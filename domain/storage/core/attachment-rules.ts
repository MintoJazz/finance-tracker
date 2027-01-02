import { DomainError } from "@/lib/domain-error";
import type { Attachment } from "../models/attachment.schema";
import type { StorageObjectMetadata } from "../models/file-storage.schema";

/** Pendentes há mais de uma hora são considerados abandonados. */
const STALE_AFTER_MS = 60 * 60 * 1000;

/** Confirmado e fora de uso há mais de um dia: sobra de uma troca ou de um envio que não chegou a ser usado. */
const UNUSED_AFTER_MS = 24 * 60 * 60 * 1000;

export const CLEANUP_BATCH_SIZE = 20;

/**
 * Decide o que fazer ao confirmar: só o dono confirma; anexo já confirmado é idempotente.
 * Lança `DomainError` para dono diferente ou status que não permite confirmar.
 */
export function resolveConfirmation(
  attachment: Pick<Attachment, "ownerPartyId" | "status">,
  partyId: number,
): "CONFIRM" | "ALREADY_CONFIRMED" {
  if (attachment.ownerPartyId !== partyId) throw new DomainError("Sem permissão para confirmar este anexo");
  if (attachment.status === "CONFIRMED") return "ALREADY_CONFIRMED";
  if (attachment.status !== "PENDING") throw new DomainError("Status de anexo inválido para confirmação");
  return "CONFIRM";
}

/** O objeto guardado precisa bater com o que foi registrado no pedido. */
export function assertStoredObjectMatches(
  attachment: Pick<Attachment, "size" | "mimeType">,
  stored: StorageObjectMetadata,
): void {
  if (stored.size !== attachment.size) throw new DomainError("Tamanho do arquivo diverge do registro");
  if (stored.mimeType !== attachment.mimeType) throw new DomainError("Tipo do arquivo diverge do registro");
}

/** Instante antes do qual um upload pendente é considerado abandonado. */
export function staleThreshold(now: Date): Date {
  return new Date(now.getTime() - STALE_AFTER_MS);
}

/** Instante antes do qual um anexo confirmado que ninguém usa pode ser apagado. */
export function unusedThreshold(now: Date): Date {
  return new Date(now.getTime() - UNUSED_AFTER_MS);
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) batches.push(items.slice(i, i + size));
  return batches;
}
