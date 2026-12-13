import { INSTALLMENT_LIST_ACTIONS } from "./list";
import type { InstallmentItemAction } from "./types";

/** As da listagem, sem "Ver detalhes" (já é a página) e sem "Arquivar" (fora desta iteração). */
export const INSTALLMENT_PROFILE_ACTIONS: InstallmentItemAction[] =
    INSTALLMENT_LIST_ACTIONS.filter((action) => action.id !== "view" && action.id !== "archive");
