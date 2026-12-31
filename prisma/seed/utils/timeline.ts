/**
 * Linha do tempo do seed: toda data dos cenários de tela parte do dia da carga (`DIR-SEED-008`).
 * Datas civis são "YYYY-MM-DD"; instantes, ISO em UTC. As fixtures de teste não usam este arquivo.
 */
import { addCivilDays, toCivilString } from "@/lib/civil-date";

const pad = (value: number) => String(value).padStart(2, "0");

/** Maior dia que existe em todos os meses. */
const LAST_COMMON_DAY = 28;

const dayOf = (civil: string) => Number(civil.slice(8));

/** Dia civil no mês pedido (`month` de 1 a 12, podendo passar do ano); o dia é limitado ao último do mês. */
function civilDate(year: number, month: number, day: number): string {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const [y, m] = [first.getUTCFullYear(), first.getUTCMonth()];
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return `${y}-${pad(m + 1)}-${pad(Math.min(day, lastDay))}`;
}

/** Avança `months` mantendo o dia, limitado ao último dia do mês. */
export function addCivilMonths(civil: string, months: number): string {
  const [year, month, day] = civil.split("-").map(Number);
  return civilDate(year, month + months, day);
}

/** Instante de um dia civil. O padrão, meio-dia UTC, fica no mesmo dia no Brasil. */
export const at = (civil: string, time = "12:00") => `${civil}T${time}:00Z`;

export type SeedTimeline = ReturnType<typeof createTimeline>;

export function createTimeline(now: Date = new Date()) {
  const today = toCivilString(now);
  const [year, month] = today.split("-").map(Number);

  const day = (offset: number) => addCivilDays(today, offset);
  /** Dia do mês atual + `offset` meses; 31 vira o último dia do mês. */
  const inMonth = (offset: number, dayOfMonth: number) => civilDate(year, month + offset, dayOfMonth);

  return {
    today,
    day,
    inMonth,
    /** Dia do ano atual + `offset` anos. */
    inYear: (offset: number, monthOfYear: number, dayOfMonth: number) =>
      civilDate(year + offset, monthOfYear, dayOfMonth),
    isPast: (civil: string) => civil < today,
    /** O próprio dia ou hoje, se ele ainda não chegou: dinheiro não sai com data futura. */
    upToToday: (civil: string) => (civil > today ? today : civil),
    /**
     * Como `day`, mas num dia que se repete em todos os meses (1 a 28): o vencimento não muda de dia ao
     * passar por um mês curto. Afasta-se de hoje quando o dia pedido é 29, 30 ou 31.
     */
    repeatableDay: (offset: number) => {
      const step = offset < 0 ? -1 : 1;
      let civil = day(offset);
      while (dayOf(civil) > LAST_COMMON_DAY) civil = addCivilDays(civil, step);
      return civil;
    },
    /**
     * Ciclo de cartão em que hoje está sempre longe das bordas: a fatura aberta (0) fecha daqui a 7 a 10
     * dias, a anterior (-1) já venceu, e assim por diante.
     */
    cardCycle: () => {
      let closing = day(10);
      while (dayOf(closing) > LAST_COMMON_DAY) closing = addCivilDays(closing, -1);
      const closingDay = dayOf(closing);
      const dueDay = ((closingDay + 6) % LAST_COMMON_DAY) + 1;

      const closes = (invoice: number) => addCivilMonths(closing, invoice);
      return {
        closingDay,
        dueDay,
        opens: (invoice: number) => addCivilDays(closes(invoice - 1), 1),
        closes,
        due: (invoice: number) => {
          const [y, m] = closes(invoice).split("-").map(Number);
          return civilDate(y, dueDay > closingDay ? m : m + 1, dueDay);
        },
      };
    },
  };
}
