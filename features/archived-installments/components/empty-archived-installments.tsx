import { Archive } from "lucide-react";

export function EmptyArchivedInstallments() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground border border-dashed rounded-lg bg-muted/10">
      <Archive className="size-8 stroke-[1.5] text-muted-foreground/60" />
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-foreground">Nenhum parcelamento arquivado</p>
        <p className="text-xs text-muted-foreground">Não há parcelamentos arquivados para exibir.</p>
      </div>
    </div>
  );
}
