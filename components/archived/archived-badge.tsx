import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ArchivedBadgeProps {
  /** Concorda com item de gênero feminino ("Arquivada", ex.: carteira). Padrão: "Arquivado". */
  feminine?: boolean;
  /** `sm` para cabeçalhos compactos (perfil, drawer). */
  size?: "default" | "sm";
  className?: string;
}

/** Estado genérico de arquivamento, com o mesmo estilo em toda superfície (`DIR-FE-016`). */
export function ArchivedBadge({ feminine = false, size = "default", className }: ArchivedBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0 border-amber-500/30 text-amber-700 dark:text-amber-400",
        size === "sm" && "px-1 py-0 text-[10px]",
        className,
      )}
    >
      {feminine ? "Arquivada" : "Arquivado"}
    </Badge>
  );
}
