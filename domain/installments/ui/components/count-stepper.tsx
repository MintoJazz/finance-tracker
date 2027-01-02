"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
    /** O que a quantidade muda, logo abaixo. */
    children?: React.ReactNode;
}

const BUTTON_CLASS = "size-11 rounded-full border-input";

/** Celular: a quantidade de parcelas, com um botão de cada lado. O número também se digita, e só vale dentro do limite. */
export function CountStepper({ value, min, max, onChange, children }: Props) {
    const [typed, setTyped] = React.useState<string | null>(null);

    const type = (text: string) => {
        const digits = text.replace(/\D/g, "").slice(0, 3);
        setTyped(digits);
        const next = Number(digits);
        if (next >= min && next <= max) onChange(next);
    };
    const step = (delta: number) => {
        setTyped(null);
        onChange(Math.max(min, Math.min(max, value + delta)));
    };

    return (
        <div className="flex flex-col items-center gap-3.5 py-5">
            <div className="flex items-center justify-center gap-7">
                <Button type="button" variant="outline" size="icon" onClick={() => step(-1)} disabled={value <= min} aria-label="Diminuir 1 parcela" className={BUTTON_CLASS}>
                    <Minus className="size-4" />
                </Button>

                <input
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label="Número de parcelas"
                    value={typed ?? String(value)}
                    onChange={(event) => type(event.target.value)}
                    onFocus={(event) => event.target.select()}
                    onBlur={() => setTyped(null)}
                    className="w-20 rounded-lg bg-transparent text-center font-mono text-4xl font-semibold tracking-tight text-foreground tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />

                <Button type="button" variant="outline" size="icon" onClick={() => step(1)} disabled={value >= max} aria-label="Aumentar 1 parcela" className={BUTTON_CLASS}>
                    <Plus className="size-4" />
                </Button>
            </div>

            {children && <span className="text-xs text-muted-foreground tabular-nums">{children}</span>}
        </div>
    );
}
