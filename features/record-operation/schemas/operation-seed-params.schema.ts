import { OPERATION_BASES, type AnyOperationBase } from "@/domain/operations/core/bases";
import { INTENT_RULES, type AnyIntentRule } from "@/domain/operations/core/intents";
import { OperationSeedSchema, type OperationSeed } from "@/domain/operations/models/operation-seed.schema";

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const toNumber = (value: string | string[] | undefined) => {
    const raw = first(value);
    return raw === undefined || raw === "" ? undefined : Number(raw);
};

type Keyed = NonNullable<OperationSeed["kind"]>;

/** A base e as intenções vêm como JSON e só valem se aceitarem abrir por endereço (`seed` de cada uma). */
function toKeyed(value: string | string[] | undefined, owners: readonly Pick<AnyOperationBase | AnyIntentRule, "key" | "seed">[]): Keyed[] {
    const raw = first(value);
    if (!raw) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return (Array.isArray(parsed) ? parsed : [parsed]).flatMap((candidate) => {
            const keyed = OperationSeedSchema.shape.kind.safeParse(candidate).data;
            const slice = owners.find(({ key }) => key === keyed?.key)?.seed?.safeParse(keyed?.slice);
            return keyed && slice?.success ? [{ key: keyed.key, slice: slice.data }] : [];
        });
    } catch {
        return [];
    }
}

/**
 * O seed a partir da query string. Cada campo vale ou é ignorado: um parâmetro estragado não derruba a
 * abertura da operação, só deixa de pré-preencher (`DIR-FE-003`: `safeParse`, nunca `.parse`).
 */
export function parseOperationSeed(
    raw: RawParams,
    bases: readonly AnyOperationBase[] = OPERATION_BASES as readonly AnyOperationBase[],
    rules: readonly AnyIntentRule[] = INTENT_RULES,
): OperationSeed {
    const shape = OperationSeedSchema.shape;
    const intents = toKeyed(raw.intents, rules);
    const candidates: Record<keyof OperationSeed, unknown> = {
        nature: first(raw.nature),
        accountId: toNumber(raw.accountId),
        accountKind: first(raw.accountKind),
        categoryId: toNumber(raw.categoryId),
        subcategoryId: toNumber(raw.subcategoryId),
        amount: toNumber(raw.amount),
        description: first(raw.description),
        dueDate: first(raw.dueDate),
        kind: toKeyed(raw.kind, bases)[0],
        intents: intents.length > 0 ? intents : undefined,
    };

    const seed: Record<string, unknown> = {};
    for (const key of Object.keys(candidates) as (keyof OperationSeed)[]) {
        const parsed = shape[key].safeParse(candidates[key]);
        if (parsed.success && parsed.data !== undefined) seed[key] = parsed.data;
    }
    return seed as OperationSeed;
}
