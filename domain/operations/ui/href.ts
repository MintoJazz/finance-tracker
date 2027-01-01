import type { OperationSeed } from "../models/operation-seed.schema";

const OPERATION_NEW_PATH = "/operations/new";

/** O endereço que abre a operação de qualquer tela; o seed só pré-preenche. A base e a intenção vão como JSON. */
export function operationHref(seed?: OperationSeed): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(seed ?? {})) {
        if (value !== undefined && value !== "") params.set(key, typeof value === "object" ? JSON.stringify(value) : String(value));
    }
    const query = params.toString();
    return query ? `${OPERATION_NEW_PATH}?${query}` : OPERATION_NEW_PATH;
}

/** A operação abre por cima da tela e dos drawers dela, sem fechá-los (`keepOpenPaths`). */
export const OPERATION_PATHS = [OPERATION_NEW_PATH];
