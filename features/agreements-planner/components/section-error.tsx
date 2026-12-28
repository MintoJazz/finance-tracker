import { Button } from "@/components/ui/button";

interface Props {
    message: string;
    onRetry: () => void;
}

/** Falha de uma seção secundária: não derruba o resto da tela (DIR-UX-005). */
export function SectionError({ message, onRetry }: Props) {
    return (
        <div role="alert" className="flex flex-col items-start gap-2 text-xs text-muted-foreground">
            <p>{message}</p>
            <Button type="button" variant="outline" size="xs" onClick={onRetry}>
                Tentar novamente
            </Button>
        </div>
    );
}
