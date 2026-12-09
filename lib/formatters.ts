import { format,isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DateRange } from "react-day-picker";

const CIVIL_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DEFAULT_TIME_ZONE = "America/Sao_Paulo";

export const formatMoney = (valorCentavos: number | bigint): string =>  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
}).format(Number(valorCentavos) / 100);

export function formatCivilDate(date: string): string {
  const match = CIVIL_DATE_REGEX.exec(date);
  if (!match) return "";

  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";

  return `${match[3]}/${match[2]}/${match[1]}`;
}

export interface FormatInstantOptions {
  timeZone?: string;
  includeTime?: boolean;
}

export function formatInstant(
  date: Date,
  options?: FormatInstantOptions,
): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  const timeZone = options?.timeZone ?? DEFAULT_TIME_ZONE;
  const includeTime = options?.includeTime ?? false;

  const formatter = new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(includeTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  });

  return formatter.format(date);
}

export function toCivilDate(data: Date): Date {
  return new Date(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate(), 12, 0, 0);
}

/**
 * @deprecated Use `formatCivilDate(date: string)` para datas civis ("YYYY-MM-DD")
 * ou `formatInstant(date: Date)` para instantes reais (`createdAt`, `removedAt`).
 */
export const formatDate = (data: Date | string | null | undefined): string => {
  if (!data) return "";
  if (typeof data === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]}`;
    }
    const d = new Date(data);
    return Number.isNaN(d.getTime()) ? "" : format(toCivilDate(d), "dd'/'MM'/'yyyy", { locale: ptBR });
  }
  return format(toCivilDate(data), "dd'/'MM'/'yyyy", { locale: ptBR });
};

export function checkDate(targetDate: Date, dateRange: DateRange): boolean {
   if (!dateRange?.from || !dateRange?.to) return false;

   return isWithinInterval(targetDate, {
     start: dateRange.from,
     end: dateRange.to
   });
}