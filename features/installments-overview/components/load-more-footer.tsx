import { Loader2 } from "lucide-react";

interface Props {
  hasItems: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: (node: HTMLDivElement | null) => void;
}

/** Fim da lista com rolagem infinita: sentinela enquanto há mais, aviso quando acabou. */
export function LoadMoreFooter({ hasItems, hasMore, isLoadingMore, sentinelRef }: Props) {
  if (hasMore) {
    return (
      <div ref={sentinelRef} className="flex w-full items-center justify-center py-4 px-4">
        {isLoadingMore && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Carregando mais parcelamentos...</span>
          </div>
        )}
      </div>
    );
  }

  if (!hasItems) return null;

  return (
    <p className="text-center text-xs text-muted-foreground py-2 px-4">
      Todos os parcelamentos foram carregados
    </p>
  );
}
