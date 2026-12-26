import { OperationSeedSchema, type OperationSeed } from "@/domain/operations/models/operation-seed.schema";

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const toNumber = (value: string | string[] | undefined) => {
    const raw = first(value);
    return raw === undefined || raw === "" ? undefined : Number(raw);
};

/**
 * O seed a partir da query string. Cada campo vale ou é ignorado: um parâmetro estragado não derruba a
 * abertura da operação, só deixa de pré-preencher (`DIR-FE-003`: `safeParse`, nunca `.parse`).
 */
export function parseOperationSeed(raw: RawParams): OperationSeed {
    const shape = OperationSeedSchema.shape;
    const candidates: Record<keyof OperationSeed, unknown> = {
        nature: first(raw.nature),
        accountId: toNumber(raw.accountId),
        accountKind: first(raw.accountKind),
        categoryId: toNumber(raw.categoryId),
        subcategoryId: toNumber(raw.subcategoryId),
        amount: toNumber(raw.amount),
        description: first(raw.description),
        dueDate: first(raw.dueDate),
    };

    const seed: Record<string, unknown> = {};
    for (const key of Object.keys(candidates) as (keyof OperationSeed)[]) {
        const parsed = shape[key].safeParse(candidates[key]);
        if (parsed.success && parsed.data !== undefined) seed[key] = parsed.data;
    }
    return seed as OperationSeed;
}
