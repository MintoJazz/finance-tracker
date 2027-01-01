import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { formatCivilDate } from "@/lib/formatters";

const dayMonth = (civil: string) => formatCivilDate(civil).slice(0, 5);

/** O período de uma fatura, sem o ano. */
export const periodText = ({ from, to }: Pick<CycleListItem, "from" | "to">) => `${dayMonth(from)} a ${dayMonth(to)}`;
