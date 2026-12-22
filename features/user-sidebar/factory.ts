import "server-only";
import { partyQueries } from "@/domain/auth/infra/instances";
import { fileStorage } from "@/domain/storage/infra/instances";
import { listUserSpaces } from "@/features/list-user-spaces/factory";
import { makeGetUserContext } from "./use-cases/get-user-context.use-case";

export const getUserContext = makeGetUserContext({
    findProfile: partyQueries.findProfileById,
    listSpaces: listUserSpaces,
    createDownloadUrl: fileStorage.createDownloadUrl,
});
