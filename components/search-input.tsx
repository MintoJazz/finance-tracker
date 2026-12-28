"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

const DEBOUNCE_MS = 300;

interface Props {
    value?: string;
    onChange: (value: string | undefined) => void;
    placeholder?: string;
    className?: string;
    autoDebounce?: boolean;
    children?: React.ReactNode;
}

export function SearchInput({
    value,
    onChange,
    placeholder,
    className,
    autoDebounce = true,
    children,
}: Props) {
    const [search, setSearch] = useState<string>(value ?? "");
    const [prevPropQ, setPrevPropQ] = useState(value);
    // Buscas enviadas que ainda não voltaram em `value`: na URL, só voltam quando o servidor responde.
    const [sent, setSent] = useState<string[]>([]);

    if (value !== prevPropQ) {
        setPrevPropQ(value);
        const echo = sent.lastIndexOf(value ?? "");
        if (echo >= 0) {
            // Resposta de uma busca que saiu daqui: o campo pode já estar adiante dela.
            setSent(sent.slice(echo + 1));
        } else {
            setSent([]);
            // Quem recebe apara o texto: o espaço ainda sendo digitado não some do campo.
            if ((value ?? "") !== search.trim()) setSearch(value ?? "");
        }
    }

    useEffect(() => {
        const next = search.trim();
        if (!autoDebounce || next === (value ?? "")) return;
        const timer = setTimeout(() => {
            setSent((pending) => (pending.at(-1) === next ? pending : [...pending, next]));
            onChange(next || undefined);
        }, DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [search, autoDebounce, value, onChange]);

    const handleChange = (val: string) => {
        setSearch(val);
        if (!autoDebounce) {
            onChange(val || undefined);
        }
    };

    return (
        <InputGroup className={cn("w-full", className)}>
            <InputGroupAddon>
                <Search className="size-4 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
                value={search}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={placeholder}
            />
            {(search || children) && (
                <InputGroupAddon align="inline-end" className="gap-1.5">
                    {search && (
                        <button
                            type="button"
                            onClick={() => handleChange("")}
                            className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5 rounded-sm transition-colors"
                            aria-label="Limpar busca"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                    {children}
                </InputGroupAddon>
            )}
        </InputGroup>
    );
}
