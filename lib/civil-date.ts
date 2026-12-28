/**
 * Datas civis ("YYYY-MM-DD") sem fuso horário.
 *
 * - Colunas `@db.Date` chegam do Prisma como meia-noite UTC do dia civil.
 * - Colunas `DateTime` de vigência (`AgreementAmountEntry.effectiveAt`) usam o dia civil
 *   do servidor (meio-dia local nas datas escolhidas pelo usuário).
 * Misturar os dois sem converter desloca o dia em fusos negativos (ex.: UTC-3).
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** Dia civil local (do servidor) de um instante. */
export function toCivilString(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Dia civil de uma coluna `@db.Date` (meia-noite UTC). */
export function utcDateToCivil(date: Date): string {
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function parseCivil(value: string): [number, number, number] {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) throw new Error(`Data inválida: ${value}`);
    return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Dia civil -> meia-noite UTC (para gravar em `@db.Date`). */
export function civilToUtcDate(value: string): Date {
    const [y, m, d] = parseCivil(value);
    return new Date(Date.UTC(y, m - 1, d));
}

/** Dia civil -> meio-dia local (para gravar em `DateTime` de vigência sem virar o dia). */
export function civilToLocalNoon(value: string): Date {
    const [y, m, d] = parseCivil(value);
    return new Date(y, m - 1, d, 12);
}

/** Dia civil -> meia-noite local (formato esperado pelo motor de ciclos, que usa `startOfDay`). */
export function civilToLocalMidnight(value: string): Date {
    const [y, m, d] = parseCivil(value);
    return new Date(y, m - 1, d);
}

export function addCivilDays(value: string, days: number): string {
    const [y, m, d] = parseCivil(value);
    return utcDateToCivil(new Date(Date.UTC(y, m - 1, d + days)));
}

/** Dias do período, contando o primeiro e o último. */
export function countCivilDays({ from, to }: { from: string; to: string }): number {
    return (civilToUtcDate(to).getTime() - civilToUtcDate(from).getTime()) / 86_400_000 + 1;
}

/** Período vizinho com a mesma quantidade de dias: o anterior (`-1`) ou o seguinte (`1`). */
export function shiftCivilRange(
    range: { from: string; to: string },
    direction: 1 | -1
): { from: string; to: string } {
    const shift = Math.max(1, countCivilDays(range)) * direction;
    return { from: addCivilDays(range.from, shift), to: addCivilDays(range.to, shift) };
}

/** Como `toCivilString`, para o valor opcional de um seletor de data. */
export function toDateString(date: Date | undefined | null): string | null {
    if (!date) return null;
    return toCivilString(date);
}

/** "YYYY-MM-DD" -> Date local ao meio-dia (evita virar o dia anterior em UTC-3). */
export function fromDateString(
    value: string | null | undefined
): Date | undefined {
    if (!value) return undefined;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return undefined;
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
}
