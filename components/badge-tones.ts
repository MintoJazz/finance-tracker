export type BadgeTone = "destructive" | "amber" | "emerald" | "neutral";

/** Selo (fundo + borda + texto) por tom. */
export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
    destructive:
        "bg-destructive/10 text-destructive border-destructive/20 dark:bg-destructive/20 dark:border-destructive/30",
    amber:
        "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40",
    emerald:
        "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40",
    neutral: "bg-muted/60 text-muted-foreground border-border/60",
};
