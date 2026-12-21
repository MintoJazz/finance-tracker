import { Input } from "@/components/ui/input";

interface Props {
    id?: string;
    value: number | undefined;
    onChange: (value: number) => void;
    onBlur?: () => void;
}

/** Dia do vencimento (1 a 31); campo vazio vale 0 para o schema recusar. */
export function DueDayInput({ id, value, onChange, onBlur }: Props) {
    return (
        <Input
            id={id}
            type="number"
            min={1}
            max={31}
            step={1}
            value={typeof value === "number" && value > 0 ? value : ""}
            onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
            onBlur={onBlur}
            className="font-mono tabular-nums"
        />
    );
}
