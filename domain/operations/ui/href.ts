import type { OperationSeed } from "../models/operation-seed.schema";

export const OPERATION_NEW_PATH = "/operations/new";

/** O endereço que abre a operação de qualquer tela; o seed só pré-preenche. */
export function operationHref(seed?: OperationSeed, basePath: string = OPERATION_NEW_PATH): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(seed ?? {})) {
        if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
}
