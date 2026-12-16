import { Search } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

interface Props {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  iconClassName?: string;
}

export function WalletSearch({ value, onValueChange, className, iconClassName }: Props) {
  const inputProps = { value, onValueChange };

  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <Search className={iconClassName} />
      </InputGroupAddon>
      <InputGroupInput {...inputProps} placeholder="Buscar por nome" />
    </InputGroup>
  );
}
