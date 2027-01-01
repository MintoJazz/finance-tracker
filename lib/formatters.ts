import { format, formatDistanceToNowStrict, formatDistanceStrict as formatDistance, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DateRange } from "react-day-picker";

const CIVIL_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DEFAULT_TIME_ZONE = "America/Sao_Paulo";

export const formatMoney = (valorCentavos: number | bigint): string =>  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
}).format(Number(valorCentavos) / 100);

/** O valor ou, quando ele ainda não foi definido (`null`), o texto que fica no lugar do número. */
export const formatOptionalMoney = (valorCentavos: number | null): string =>
  valorCentavos === null ? "Sem valor" : formatMoney(valorCentavos);

/**
 * Valor curto, sem símbolo e sem centavos quando inteiro ("35.000", "1.234,50").
 * Para legendas em que a moeda já está implícita pelo valor ao lado.
 */
export const formatMoneyShort = (valorCentavos: number | bigint): string => {
  const reais = Number(valorCentavos) / 100;
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: Number.isInteger(reais) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(reais);
};

/** Idioma dos calendários (`components/ui/calendar`). */
export const CALENDAR_LOCALE = ptBR;

/** "5 de março" para uma data que se repete todo ano; o ano bissexto é só referência, para permitir 29/02. */
export function formatDayMonth(day: number, month: number): string {
  return format(new Date(2024, month - 1, day, 12), "d 'de' MMMM", { locale: ptBR });
}

/** "03/2027" para uma data civil "YYYY-MM-DD"; "—" quando ausente ou inválida. */
export function formatCivilMonthYear(date: string | null | undefined): string {
  const match = date ? CIVIL_DATE_REGEX.exec(date) : null;
  return match ? `${match[2]}/${match[1]}` : "—";
}

/** "dezembro" para uma data civil "YYYY-MM-DD"; vazio quando inválida. */
export function formatCivilMonthName(date: string): string {
  const match = CIVIL_DATE_REGEX.exec(date);
  return match ? format(new Date(Number(match[1]), Number(match[2]) - 1, 1), "MMMM", { locale: ptBR }) : "";
}

export function formatCivilDate(date: string): string {
  const match = CIVIL_DATE_REGEX.exec(date);
  if (!match) return "";

  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";

  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** Período entre duas datas civis: "01/12/2026 a 31/12/2026". */
export function formatCivilPeriod(from: string, to: string): string {
  return `${formatCivilDate(from)} a ${formatCivilDate(to)}`;
}

/**
 * Rótulo de um dia para cabeçalhos de grupo: "Seg, 5 de outubro", com o ano quando não é o
 * de `today`. A data civil é lida por partes, sem fuso.
 */
export function formatCivilDateLabel(date: string, today: Date = new Date()): string {
  const match = CIVIL_DATE_REGEX.exec(date);
  if (!match) return date;

  const day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  const pattern =
    day.getFullYear() === today.getFullYear()
      ? "EEEEEE, d 'de' MMMM"
      : "EEEEEE, d 'de' MMMM 'de' yyyy";
  const label = format(day, pattern, { locale: ptBR });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Distância de um instante até agora: "há 2 meses". */
export function formatRelativeInstant(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  return formatDistanceToNowStrict(date, { locale: ptBR, addSuffix: true });
}

/**
 * Distância de uma data civil até `today`: "hoje" no mesmo dia; nos demais, "há 2 meses".
 */
export function formatRelativeCivilDate(date: string, today: Date = new Date()): string {
  const match = CIVIL_DATE_REGEX.exec(date);
  if (!match) return "";

  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const from = new Date(year, month, day);
  const to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (from.getTime() === to.getTime()) return "hoje";

  return formatDistance(from, to, { locale: ptBR, addSuffix: true });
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