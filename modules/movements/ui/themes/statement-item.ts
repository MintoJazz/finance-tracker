import type { LucideIcon } from "lucide-react";
import {
    ArrowLeftRight,
    CheckCircle2,
    CreditCard,
    FileText,
    Handshake,
    RotateCcw,
    SlidersHorizontal,
    Tag,
    Wallet,
} from "lucide-react";
import type { MovementEntryType } from "@/modules/movements/models/movement-entry.schema";
import type { AccountType } from "@/modules/movements/models/account-link.schema";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";

/**
 * Mapas fixos de aparência do extrato (DIR-FE-021). Leem só valores semânticos que o backend
 * já resolveu na perspectiva da conta: nenhum ramo aqui conhece carteira, cartão ou outro contexto.
 */

export interface AvatarAppearance {
    icon: LucideIcon;
    className: string;
    title?: string;
}

const ACCOUNT_AVATARS: Readonly<Record<AccountType, AvatarAppearance>> = {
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

/** Lançamentos sem conta do outro lado: o tipo é o que identifica o item. */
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
 * Avatar do item. `null` significa "use a aparência cadastrada da conta principal" (ícone/cor).
 * Ordem: transferência; quitação que reduziu uma dívida; aparência cadastrada;
 * tipo, quando não há outra conta; tipo da conta principal.
 */
export function resolveAvatarAppearance(item: MovementListItem): AvatarAppearance | null {
    if (item.kind === "TRANSFER") return TRANSFER_AVATAR;
    if (item.kind === "SETTLEMENT" && item.effect === "decrease" && item.favorable) {
        return DEBT_SETTLED_AVATAR;
    }
    const [main] = item.links;
    if (!main) return KIND_ONLY_AVATARS[item.kind] ?? FALLBACK_AVATAR;
    if (main.target.icon || main.target.color) return null;
    return ACCOUNT_AVATARS[main.type];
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

/** Na linha mobile a direção da transferência vira seta (DIR-UX-011). */
const TRANSFER_ARROWS = { increase: "← ", decrease: "→ " } as const;

/** Tipos que se explicam pelo nome na linha; os demais levam a relação junto ("Fatura Nubank"). */
const SELF_EXPLANATORY: ReadonlySet<AccountType> = new Set([
    "CATEGORY",
    "PAYABLE",
    "RECEIVABLE",
    "INSTALLMENT",
]);

/** Meta da linha mobile: a conta principal do outro lado, curta, e quantas mais há. */
export function resolveLinksMeta(item: Pick<MovementListItem, "kind" | "effect" | "links">): string | null {
    const [main, ...others] = item.links;
    if (!main) return null;

    const isCustody = main.type === "WALLET" || main.type === "RESERVE";
    let prefix = "";
    if (item.kind === "TRANSFER" && isCustody) prefix = TRANSFER_ARROWS[item.effect];
    else if (!SELF_EXPLANATORY.has(main.type)) prefix = `${main.label} `;

    const more = others.length > 0 ? ` +${others.length}` : "";
    return `${prefix}${main.target.name}${more}`;
}
