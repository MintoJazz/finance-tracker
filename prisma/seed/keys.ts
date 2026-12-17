/**
 * Chaves do `SeedContext`, num só lugar. Fica fora de `modules/` para que nenhum módulo
 * importe outro.
 */
import type { createAgreement } from "./factories/agreement.factory";
import type { CategoryTree } from "./factories/category.factory";
import type { createCreditCard } from "./factories/credit-card.factory";
import type { ContextScope } from "./factories/types";
import type { createWallet } from "./factories/wallet.factory";
import type { ANA_CATEGORY_TREE, DEFAULT_CATEGORY_TREE } from "./presets/categories.preset";
import type { SeedKey } from "./types";

const key = <T>(name: string) => name as SeedKey<T>;

type Wallet = Awaited<ReturnType<typeof createWallet>>;
type Agreement = Awaited<ReturnType<typeof createAgreement>>;
type CreditCard = Awaited<ReturnType<typeof createCreditCard>>;

type SubKey<TTree extends readonly { subcategories: readonly { key: string }[] }[]> =
  TTree[number]["subcategories"][number]["key"];
type AnaCategories = CategoryTree<SubKey<typeof ANA_CATEGORY_TREE>>;
type DefaultCategories = CategoryTree<SubKey<typeof DEFAULT_CATEGORY_TREE>>;

/** Outro usuário: contexto padrão, carteiras e categorias. */
interface UserSeed<TWallet extends string> {
  space: ContextScope;
  wallets: Record<TWallet, Wallet>;
  categories: DefaultCategories;
}

export const ANA_USER = key<ContextScope>("ana.user");
export const ANA_WALLETS = key<
  Record<
    "nubank" | "itau" | "reservaSelic" | "carteiraFisica" | "ricoCorretora" | "santanderAntigo",
    Wallet
  >
>("ana.wallets");
export const ANA_CATEGORIES = key<AnaCategories>("ana.categories");
export const ANA_AGREEMENTS = key<
  Record<
    | "contratoAluguel"
    | "contratoEnergia"
    | "contratoInternet"
    | "contratoCondominio"
    | "contratoUnimed"
    | "contratoAcademia"
    | "contratoAguaCorsan"
    | "contratoGeekBoxDia31",
    Agreement
  >
>("ana.agreements");
export const ANA_CREDIT_CARDS = key<
  Record<
    "cartaoUltravioleta" | "cartaoItau" | "cartaoXp" | "cartaoC6" | "cartaoInter",
    CreditCard
  >
>("ana.creditCards");

export const BRUNO = key<UserSeed<"inter" | "picPay">>("users.bruno");
export const CARLA = key<UserSeed<"santander" | "c6" | "dinheiro">>("users.carla");
export const DIEGO = key<UserSeed<"bradesco" | "mercadoPago">>("users.diego");
export const EDUARDA = key<UserSeed<"nubank" | "caixa">>("users.eduarda");

export const FAMILY = key<{
  space: ContextScope;
  wallets: { contaConjunta: Wallet };
  categories: DefaultCategories;
  agreements: { condominioAgreement: Agreement };
}>("spaces.family");
