import { Badge } from "@/components/ui/badge";

interface Props {
  title: string;
  total: number;
  /** Ação à direita do título. */
  action?: React.ReactNode;
}

export function StatementHeader({ title, total, action }: Props) {
  return (
    <div className="flex items-center justify-between px-4">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        <Badge variant="outline" className="tabular-nums text-xs">
          {total}
        </Badge>
      </div>
      {action}
    </div>
  );
}
