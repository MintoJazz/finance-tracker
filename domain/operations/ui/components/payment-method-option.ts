import { Wallet } from "lucide-react";
import type { WizardOption } from "@/components/wizard";

/** A opção do meio de pagamento, com o mesmo texto em todo acordo que pode deixá-lo para a hora de pagar. */
export const PAYMENT_METHOD_OPTION = {
    key: "hasPaymentMethod",
    label: "Escolher meio de pagamento",
    icon: Wallet,
    description: "Sem ele, o meio de pagamento é escolhido ao registrar o pagamento.",
} satisfies WizardOption;

/** Como a revisão mostra o acordo que ficou sem meio de pagamento. */
export const NO_PAYMENT_METHOD_TEXT = "Escolher ao pagar";
