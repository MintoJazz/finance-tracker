import { z } from "zod";

export const SpaceAccessSchema = z.object({
  canViewBalances: z.boolean(),
  canManageBalances: z.boolean(),
});

export type SpaceAccess = z.infer<typeof SpaceAccessSchema>;
export type SpacePermission = keyof SpaceAccess;
