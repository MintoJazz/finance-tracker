import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { InputGroupButton } from "@/components/ui/input-group";

interface Props {
  activeCount: number;
  onClick: () => void;
  "aria-label": string;
}

/** Botão de filtros para dentro de um campo de busca (`InputGroup`). */
export function FilterButton({ activeCount, onClick, "aria-label": ariaLabel }: Props) {
  return (
    <InputGroupButton
      type="button"
      variant="ghost"
      size="xs"
      onClick={onClick}
      className="h-6 gap-1 px-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-accent/60"
      aria-label={ariaLabel}
    >
      <SlidersHorizontal className="size-3.5 text-muted-foreground" />
      <span>Filtros</span>
      {activeCount > 0 && (
        <Badge variant="secondary" className="h-4 min-w-4 px-1 text-[10px] font-bold">
          {activeCount}
        </Badge>
      )}
    </InputGroupButton>
  );
}
