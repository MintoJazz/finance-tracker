"use client";

import type { ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { getEntityColorTheme } from "@/components/entity-avatar";
import { usePageTitleRef } from "@/components/header";
import { Card } from "@/components/ui/card";
import { getHashColorStyle } from "@/lib/avatar-utils";
import { cn } from "@/lib/utils";

interface ProfileHeaderProps {
    name: string;
    icon: ReactNode;
    /** Cor da entidade. Sem ela, a cor sai do nome. */
    color?: string | null;
    /** Regra ou tipo, abaixo do nome. */
    subtitle: ReactNode;
    badge?: ReactNode;
    isMuted?: boolean;
    /** Os dados, em colunas (`ProfileHeaderFact`). */
    children: ReactNode;
    /** Progresso, abaixo dos dados. */
    footer?: ReactNode;
}

/** Cabeçalho do conteúdo no perfil do desktop: identidade na faixa colorida e os dados em colunas. */
export function ProfileHeader({ name, icon, color, subtitle, badge, isMuted, children, footer }: ProfileHeaderProps) {
    const { palette, style } = getEntityColorTheme(color);
    const titleRef = usePageTitleRef();
    const theme = palette || style ? style : getHashColorStyle(name);

    return (
        <Card>
            <div
                className={cn("flex items-center gap-3.5 border-b px-4 py-3.5", palette?.bg)}
                style={theme ? { backgroundColor: theme.backgroundColor } : undefined}
            >
                <span
                    aria-hidden
                    className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-2xl border bg-background [&_svg]:size-6",
                        palette?.text,
                        palette?.border,
                        isMuted && "opacity-75",
                    )}
                    style={theme ? { color: theme.color, borderColor: theme.color } : undefined}
                >
                    {icon}
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <h2 ref={titleRef} className="truncate text-lg font-semibold tracking-tight" title={name}>
                            {name}
                        </h2>
                        {badge}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
                </div>
            </div>
            <dl className="grid auto-cols-fr grid-flow-col divide-x">{children}</dl>
            {footer && <div className="px-4 pb-4">{footer}</div>}
        </Card>
    );
}

interface ProfileHeaderFactProps {
    label: string;
    children: ReactNode;
    /** Botão de ocultar os valores, ao lado do rótulo. */
    visibility?: { isVisible: boolean; onToggle: () => void };
    className?: string;
}

export function ProfileHeaderFact({ label, children, visibility, className }: ProfileHeaderFactProps) {
    const VisibilityIcon = visibility?.isVisible ? Eye : EyeOff;

    return (
        <div className="flex min-w-0 flex-col gap-1 px-4 py-3">
            <dt className="flex h-4 items-center gap-1.5 text-xs text-muted-foreground">
                <span className="truncate">{label}</span>
                {visibility && (
                    <button
                        type="button"
                        onClick={visibility.onToggle}
                        aria-label={visibility.isVisible ? "Ocultar valores" : "Mostrar valores"}
                        className="relative rounded-sm outline-none after:absolute after:-inset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                        <VisibilityIcon className="size-3.5" />
                    </button>
                )}
            </dt>
            <dd className={cn("flex h-7 items-center text-sm font-medium", className)}>
                <span className="truncate">{children}</span>
            </dd>
        </div>
    );
}

/** Valor em dinheiro do cabeçalho. */
export const PROFILE_AMOUNT_CLASS = "font-mono text-lg font-semibold tabular-nums";
export const HIDDEN_AMOUNT = "R$ ••••••";
