import "server-only";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeSwitchSpace } from "./use-cases/switch-space.use-case";

export const switchSpace = makeSwitchSpace({
    findMember: contextMemberQueries.findByContextAndParty,
});
