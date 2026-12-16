import { Eye, EyeOff } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";

interface Props {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  className?: string;
  /** Rótulo, que muda com o espaço disponível. */
  children: React.ReactNode;
}

export function ReversedToggle({ pressed, onPressedChange, className, children }: Props) {
  return (
    <Toggle
      size="sm"
      variant="outline"
      pressed={pressed}
      onPressedChange={onPressedChange}
      className={className}
      aria-label="Incluir movimentações estornadas"
    >
      {pressed ? (
        <Eye className="size-3.5" />
      ) : (
        <EyeOff className="size-3.5 text-muted-foreground" />
      )}
      {children}
    </Toggle>
  );
}
