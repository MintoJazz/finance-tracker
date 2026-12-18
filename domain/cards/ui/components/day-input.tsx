import { Input } from "@/components/ui/input";

interface Props {
  value: unknown;
  onChange: (value: number | "") => void;
  placeholder: string;
}

/** Dia do mês (1 a 31); vazio enquanto o usuário não digita. */
export function DayInput({ value, onChange, placeholder }: Props) {
  return (
    <Input
      type="number"
      min={1}
      max={31}
      step={1}
      placeholder={placeholder}
      value={typeof value === "number" && value > 0 ? value : ""}
      onChange={(e) => {
        const next = e.target.value;
        onChange(next === "" ? "" : Number(next));
      }}
      className="font-mono tabular-nums"
    />
  );
}
