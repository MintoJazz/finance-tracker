import "server-only";
import { spaceQueries } from "@/domain/space/infra/instances";
import { makeListUserSpaces } from "./use-cases/list-user-spaces.use-case";

export const listUserSpaces = makeListUserSpaces({
    findActiveByParty: spaceQueries.findActiveByParty,
});
