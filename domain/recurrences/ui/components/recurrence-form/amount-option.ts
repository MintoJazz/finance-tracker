import { CircleDollarSign } from "lucide-react";
import type { WizardOption } from "@/components/wizard";

/** A opção do valor da recorrência: a conta que varia, como luz e água, fica sem um (`DEC-042`). */
export const AMOUNT_OPTION = {
    key: "hasAmount",
    label: "Definir valor",
    icon: CircleDollarSign,
    description: "Sem ele, o valor é informado ao registrar cada pagamento e fica fora dos totais até lá.",
} satisfies WizardOption;

/** Como a revisão mostra a recorrência que ficou sem valor. */
export const NO_AMOUNT_TEXT = "Informar ao pagar";
