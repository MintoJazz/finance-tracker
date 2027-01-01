import { CircleDollarSign } from "lucide-react";
import type { WizardOption } from "@/components/wizard";

/** A opção do valor, com o mesmo texto em todo acordo que pode ficar sem um até pagar (`DEC-042`). */
export const AMOUNT_OPTION = {
    key: "hasAmount",
    label: "Definir valor",
    icon: CircleDollarSign,
    description: "Sem ele, o valor é informado ao registrar o pagamento e fica fora dos totais até lá.",
} satisfies WizardOption;

/** Como a revisão mostra o acordo que ficou sem valor. */
export const NO_AMOUNT_TEXT = "Informar ao pagar";
