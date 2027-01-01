/** O dia digitado, de 1 a 31; `null` com o campo vazio. Uma tecla que levaria para fora disso não muda nada. */
export function parseMonthDay(text: string, current: number | null): number | null {
    const digits = text.replace(/\D/g, "");
    if (!digits) return text ? current : null;
    const day = Number(digits);
    return day >= 1 && day <= 31 ? day : current;
}
