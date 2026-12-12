import { getHashColorStyle, getInitials } from "@/lib/avatar-utils"
import { cn } from "@/lib/utils"
import type { EntityOption } from "@/types/entity.types"
import { getEntityColorTheme } from "./color-theme"
import { EntityIcon } from "./entity-icon"

export interface EntityAvatarProps extends Pick<EntityOption, "name" | "icon" | "color"> {
  /** sm 28px · md 32px (linha e vínculo) · lg 40px · xl 48px (cabeçalho da gaveta) */
  size?: "sm" | "md" | "lg" | "xl"
  /** Item fora de uso. */
  dimmed?: boolean
  className?: string
}

const SIZES = {
  sm: { box: "size-7 min-w-7 rounded-lg text-[10px]", icon: 14 },
  md: { box: "size-8 min-w-8 rounded-md text-xs", icon: 16 },
  lg: { box: "size-10 min-w-10 rounded-lg text-base", icon: 20 },
  xl: { box: "size-12 min-w-12 rounded-[12px] text-base", icon: 24 },
} as const

/** Imagem de qualquer entidade a partir da identidade dela; sem ícone nem cor, as iniciais. */
export function EntityAvatar({ name, icon, color, size = "md", dimmed, className }: EntityAvatarProps) {
  const { box, icon: iconSize } = SIZES[size]
  const boxClassName = cn(
    "flex shrink-0 items-center justify-center select-none transition-colors",
    box,
    dimmed && "opacity-60"
  )

  if (!icon && !color) {
    return (
      <span
        aria-hidden
        style={getHashColorStyle(name)}
        className={cn(boxClassName, "border font-medium", className)}
      >
        {getInitials(name)}
      </span>
    )
  }

  const { palette, style } = getEntityColorTheme(color)

  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        boxClassName,
        palette ? cn(palette.bg, palette.text) : !style && "bg-muted/70 text-muted-foreground",
        className
      )}
    >
      <EntityIcon name={icon} size={iconSize} />
    </span>
  )
}
