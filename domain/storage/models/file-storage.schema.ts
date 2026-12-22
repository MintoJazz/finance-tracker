import { z } from "zod";

export const CreateUploadUrlParamsSchema = z.object({
  key: z.string(),
  mimeType: z.string(),
  size: z.number().int().nonnegative(),
  expiresInSec: z.number().int().positive().optional(),
});
export type CreateUploadUrlParams = z.infer<typeof CreateUploadUrlParamsSchema>;

/** Metadados do objeto guardado no storage, lidos com `head`. */
export const StorageObjectMetadataSchema = z.object({
  size: z.number().int().nonnegative(),
  mimeType: z.string(),
});
export type StorageObjectMetadata = z.infer<typeof StorageObjectMetadataSchema>;
