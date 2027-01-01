/** O dia digitado, de 1 a 31; `null` com o campo vazio. Uma tecla que levaria para fora disso não muda nada. */
export function parseMonthDay(text: string, current: number | null): number | null {
    const digits = text.replace(/\D/g, "");
    if (!digits) return text ? current : null;
    const day = Number(digits);
    return day >= 1 && day <= 31 ? day : current;
}

/** O dia e o mês digitados, com a barra posta sozinha. */
export const maskDayMonth = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

/** `05/03`; `null` enquanto não for um dia que existe. 29/02 vale, como no calendário. */
export function parseDayMonth(text: string): { day: number; month: number } | null {
    const [, day, month] = /^(\d{2})\/(\d{2})$/.exec(text)?.map(Number) ?? [];
    if (!day || !month || month > 12 || day > new Date(Date.UTC(2024, month, 0)).getUTCDate()) return null;
    return { day, month };
}
