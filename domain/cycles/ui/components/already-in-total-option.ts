import { ListChecks } from "lucide-react";
import { formatMoney } from "@/lib/formatters";

/** A opção de quem lança algo que já estava no total da fatura, com o mesmo texto na compra e no parcelamento. */
export const ALREADY_IN_TOTAL_OPTION = {
    label: "Já está no total da fatura",
    icon: ListChecks,
    description: 'O valor sai do "Não detalhado", e o total da fatura não muda. Sem isto, ele soma.',
};

/** O que acontece com o total, ao lado do nome da opção. */
export function alreadyInTotalText(isOn: boolean, amount = 0, available = Infinity): string {
    if (!isOn) return "Soma";
    return amount > available ? `Só há ${formatMoney(available)}` : "Não soma";
}
