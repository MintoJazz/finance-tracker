import type { LucideIcon } from "lucide-react";
import {
    ArrowDownLeft,
    ArrowLeftRight,
    ArrowUpRight,
    CheckCircle2,
    CreditCard,
    FileText,
    Handshake,
    RotateCcw,
    ShoppingBag,
    SlidersHorizontal,
    Tag,
    Wallet,
} from "lucide-react";
import type { MovementEntryType } from "@/modules/movements/models/movement-entry.schema";
import type {
    MovementCounterpart,
    MovementCounterpartAccount,
    MovementCounterpartRelation,
    MovementListItem,
} from "@/modules/movements/models/movement-list-item.schema";

/**
 * Mapas fixos de aparência do extrato (DIR-FE-021). Leem só valores semânticos que o backend
 * já resolveu na perspectiva da conta: nenhum ramo aqui conhece carteira, cartão ou outro contexto.
 */

export interface AvatarAppearance {
    icon: LucideIcon;
    className: string;
    title?: string;
}

/** Ícone do tipo de lançamento (rodapé do item e avatar sem contraparte). */
export const KIND_ICONS: Readonly<Record<MovementEntryType, LucideIcon>> = {
    INCOME: ArrowDownLeft,
    EXPENSE: ArrowUpRight,
    PURCHASE: ShoppingBag,
    PROVISION: FileText,
    SETTLEMENT: CheckCircle2,
    TRANSFER: ArrowLeftRight,
    ADJUSTMENT: SlidersHorizontal,
    REVERSAL: RotateCcw,
};

const ACCOUNT_AVATARS: Readonly<Record<MovementCounterpartAccount, AvatarAppearance>> = {
    CATEGORY: { icon: Tag, className: "bg-muted/70 text-muted-foreground" },
    WALLET: { icon: Wallet, className: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    RESERVE: { icon: Wallet, className: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    CREDIT: {
        icon: CreditCard,
        className: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    },
    PAYABLE: { icon: Handshake, className: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
    RECEIVABLE: {
        icon: Handshake,
        className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    INSTALLMENT: {
        icon: Handshake,
        className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
};

/** Lançamentos sem contraparte: o tipo é o que identifica o item. */
const KIND_ONLY_AVATARS: Partial<Readonly<Record<MovementEntryType, AvatarAppearance>>> = {
    ADJUSTMENT: {
        icon: SlidersHorizontal,
        className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        title: "Ajuste",
    },
    REVERSAL: {
        icon: RotateCcw,
        className: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
        title: "Estorno",
    },
    PROVISION: {
        icon: FileText,
        className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
        title: "Provisão",
    },
};

const TRANSFER_AVATAR: AvatarAppearance = {
    icon: ArrowLeftRight,
    className: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    title: "Transferência / Cessão",
};

const DEBT_SETTLED_AVATAR: AvatarAppearance = {
    icon: CheckCircle2,
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    title: "Quitação",
};

const FALLBACK_AVATAR: AvatarAppearance = {
    icon: FileText,
    className: "bg-muted/70 text-muted-foreground",
};

/**
 * Avatar do item. `null` significa "use a aparência cadastrada da contraparte" (ícone/cor).
 * Ordem: transferência; quitação que reduziu uma dívida; aparência cadastrada;
 * tipo sem contraparte; conta da contraparte.
 */
export function resolveAvatarAppearance(item: MovementListItem): AvatarAppearance | null {
    if (item.kind === "TRANSFER") return TRANSFER_AVATAR;
    if (item.kind === "SETTLEMENT" && item.effect === "decrease" && item.favorable) {
        return DEBT_SETTLED_AVATAR;
    }
    const { account, appearance } = item.counterpart;
    if (appearance && (appearance.icon || appearance.color)) return null;
    if (!account) return KIND_ONLY_AVATARS[item.kind] ?? FALLBACK_AVATAR;
    return ACCOUNT_AVATARS[account];
}

/** Sinal e cor do valor: só o que é favorável à conta ganha destaque e sinal. */
export function resolveAmountAppearance(item: Pick<MovementListItem, "effect" | "favorable">): {
    prefix: string;
    className: string;
} {
    if (!item.favorable) return { prefix: "", className: "text-foreground" };
    return {
        prefix: item.effect === "increase" ? "+ " : "- ",
        className: "text-emerald-600 dark:text-emerald-400",
    };
}

const RELATION_PREFIXES: Readonly<Record<MovementCounterpartRelation, string>> = {
    to: "Para: ",
    from: "De: ",
    "paid-with": "Pago com ",
    invoice: "Fatura: ",
    contract: "Contrato: ",
};

/** Página de perfil de cada tipo de conta; `null` enquanto o perfil não existir. */
const ACCOUNT_ROUTES: Readonly<
    Record<MovementCounterpartAccount, ((id: number) => string) | null>
> = {
    CATEGORY: null,
    WALLET: (id) => `/wallets/${id}`,
    RESERVE: (id) => `/wallets/${id}`,
    CREDIT: (id) => `/cards/${id}`,
    PAYABLE: (id) => `/recurrences/${id}`,
    RECEIVABLE: (id) => `/recurrences/${id}`,
    INSTALLMENT: null,
};

export interface CounterpartSubtitle {
    text: string;
    href: string | null;
}

export function resolveCounterpartSubtitle(
    counterpart: MovementCounterpart
): CounterpartSubtitle | null {
    if (!counterpart.name) return null;

    const prefix = counterpart.relation ? RELATION_PREFIXES[counterpart.relation] : "";
    const route =
        counterpart.navigable && counterpart.account && counterpart.id !== null
            ? ACCOUNT_ROUTES[counterpart.account]
            : null;

    return {
        text: `${prefix}${counterpart.name}`,
        href: route && counterpart.id !== null ? route(counterpart.id) : null,
    };
}
