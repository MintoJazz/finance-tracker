import { z } from "zod";
import { ProfileSchema } from "@/domain/auth/models/profile.schema";
import { UserContextOptionSchema } from "@/domain/space/models/user-context-option.schema";

export const UserContextDataSchema = z.object({
  profile: ProfileSchema,
  contexts: z.array(UserContextOptionSchema),
  activeContextId: z.number().int().positive(),
});

export type UserContextData = z.infer<typeof UserContextDataSchema>;
