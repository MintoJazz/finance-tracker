import { formatMoney } from "@/lib/formatters";
import type { AccountOption } from "../../models/operation-options.schema";

/** Receber só aceita carteira, e é assim que o campo se chama. */
export const accountFieldTexts = (isIncome: boolean) => (isIncome ? { label: "Carteira", placeholder: "Escolher carteira" } : { label: "Meio de pagamento", placeholder: "Escolher meio de pagamento" });

/** O rótulo ocupa a linha inteira, para o saldo ficar na ponta direita. */
export const ACCOUNT_FIELD_CLASS = "[&>label]:w-full [&>label]:items-baseline [&>label]:justify-between";

/** O rótulo do meio de pagamento, com o saldo ou o limite do escolhido. */
export function AccountLabel({ isIncome, account }: { isIncome: boolean; account: AccountOption | undefined }) {
    return (
        <>
            {accountFieldTexts(isIncome).label}
            {account && (
                <span className="truncate text-xs font-normal text-muted-foreground">
                    {account.kind === "CREDIT" ? "Limite" : "Saldo"} <span className="font-mono tabular-nums">{formatMoney(account.balance)}</span>
                </span>
            )}
        </>
    );
}
