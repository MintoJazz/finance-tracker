import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import type {
    PlannerCardLimit,
    PlannerSimulation,
    PlannerSimulationBalance,
    PlannerSimulationLimit,
} from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";
import type { SimulationAccountEntry, SimulationAccountGroup } from "./simulation-groups";

/** O que a mudança significa para quem usa, e não o sinal dela. */
export type SimulationTone = "good" | "bad" | "neutral";

interface SimulationChange {
    text: string;
    tone: SimulationTone;
}

/** Textos da linha de uma conta. À direita vai só o valor (ou "Quitado"), para o nome ter a largura que ele deixa. */
export interface SimulationRowText {
    /** Abaixo do nome. */
    label: string;
    labelTone?: SimulationTone;
    /** O que fica ou, sem os saldos, o tamanho da mudança. */
    value: string;
    valueTone: SimulationTone;
    /** Abaixo do valor: a mudança da carteira, que é um número. */
    support?: SimulationChange;
    /** Abaixo do valor: o que ele é. */
    caption?: SimulationChange;
    /** Com os saldos: a conta de hoje até depois, na linha aberta. */
    details?: SimulationDetail[];
    /** O que o valor é, com a gaveta aberta; sem isso, vale o `label`. */
    valueLabel?: string;
}

export interface SimulationDetail {
    label: string;
    value: string;
    tone?: SimulationTone;
}

export const signTone = (value: number): SimulationTone => (value > 0 ? "good" : value < 0 ? "bad" : "neutral");

const signedChange = (change: number): SimulationChange => ({ text: formatDifference(change === 0 ? 0 : change), tone: signTone(change) });

const changeDetail = ({ text, tone }: SimulationChange): SimulationDetail => ({ label: "Mudança", value: text, tone });

/** Uma dívida que muda: o sinal sozinho não diria se ela sobe ou desce. */
function debtChange(before: number, after: number) {
    const change = after - before;
    const verb = change === 0 ? "não muda" : change < 0 ? "diminui" : "aumenta";
    const amount = formatMoney(Math.abs(change));
    const tone: SimulationTone = change === 0 ? "neutral" : change < 0 ? "good" : "bad";
    return { change, verb, amount, tone, phrase: change === 0 ? verb : `${verb} ${amount}` };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Carteiras: quanto sobra. */
export function walletsText({ before, change, after }: PlannerSimulation["wallets"], showBalances: boolean): SimulationRowText {
    const difference = { text: formatDifference(change), tone: signTone(change) };
    if (!showBalances) return { label: "Mudança no saldo", value: difference.text, valueTone: difference.tone };

    const today = formatMoney(before);
    return {
        label: `Saldo hoje ${today}`,
        value: formatMoney(after),
        valueTone: after < 0 ? "bad" : "neutral",
        support: difference,
        details: [
            { label: "Saldo hoje", value: today },
            changeDetail(difference),
            { label: "Saldo depois", value: formatMoney(after) },
        ],
        valueLabel: "Saldo depois",
    };
}

type CardBalance = PlannerSimulationBalance & Pick<SimulationAccountGroup, "limit">;

/** Cartão: quanto limite fica. Sem limite cadastrado, quanto se deve. */
export const cardText = ({ limit, ...debt }: CardBalance, showBalances: boolean): SimulationRowText =>
    limit ? limitText(limit, debt, showBalances) : debtText(debt, showBalances);

const limitDetail = ({ available, exceeded }: PlannerCardLimit, when: string): SimulationDetail =>
    exceeded > 0
        ? { label: `Acima do limite ${when}`, value: formatMoney(exceeded), tone: "bad" }
        : { label: `Limite disponível ${when}`, value: formatMoney(available) };

function limitText(
    { before, change, after }: PlannerSimulationLimit,
    debt: PlannerSimulationBalance,
    showBalances: boolean,
): SimulationRowText {
    const amount = formatMoney(Math.abs(change));
    const verb = change > 0 ? "Libera" : "Usa";
    const tone = signTone(change);
    if (!showBalances) return { label: change === 0 ? "Limite não muda" : `${verb} limite`, value: amount, valueTone: tone };

    const label = change === 0 ? "Não muda" : `${verb} ${amount}`;
    const isExceeded = after.exceeded > 0;
    const afterDetail = limitDetail(after, "depois");
    return {
        label,
        labelTone: tone,
        value: afterDetail.value,
        valueTone: isExceeded ? "bad" : "neutral",
        caption: isExceeded ? { text: "Acima do limite", tone: "bad" } : { text: "Limite disponível", tone: "neutral" },
        details: [
            limitDetail(before, "hoje"),
            changeDetail({ text: label, tone }),
            afterDetail,
            debtDetail(debt.after, "Dívida total depois"),
        ],
        valueLabel: afterDetail.label,
    };
}

/** Pago a mais, o cartão não tem dívida: o saldo é a favor de quem usa. */
const debtDetail = (balance: number, label: string): SimulationDetail => ({
    label,
    value: balance > 0 ? `${formatMoney(balance)} a favor` : formatMoney(Math.abs(balance)),
});

/** A dívida é negativa no contrato e aparece sem o sinal. */
function debtText({ before, after }: PlannerSimulationBalance, showBalances: boolean): SimulationRowText {
    const { verb, amount, tone, phrase } = debtChange(-before, -after);
    if (!showBalances) return { label: `Dívida ${verb}`, value: amount, valueTone: tone };

    const change = { text: capitalize(phrase), tone };
    const afterDetail = debtDetail(after, "Dívida depois");
    return {
        label: change.text,
        labelTone: tone,
        value: afterDetail.value,
        valueTone: "neutral",
        caption: { text: afterDetail.label, tone: "neutral" },
        details: [debtDetail(before, "Dívida hoje"), changeDetail(change), afterDetail],
        valueLabel: afterDetail.label,
    };
}

const PERSON_LABELS = {
    PAYABLE: { owes: "Você deve", settles: "Você paga", owed: "Você devia" },
    RECEIVABLE: { owes: "Deve a você", settles: "Você recebe", owed: "Devia a você" },
};

const OPEN_AFTER = "Em aberto depois";

/** O dinheiro da cobrança, com o sinal da carteira. O ciclo sem lançamento não muda o que está em aberto: fica sem sinal. */
export const personEntryText = (type: SimulationAccountGroup["type"], { isRecorded, step }: SimulationAccountEntry) =>
    isRecorded ? signedChange(type === "PAYABLE" ? -step.amount : step.amount) : { text: formatMoney(step.amount), tone: "neutral" as const };

/**
 * Pessoa. Sem os saldos, o dinheiro que se move: sai ou entra, com sinal. Com eles, quem ainda deve a quem,
 * somando tudo o que está em aberto com ela: o sentido vai em palavras, e o valor é o que fica, sem sinal.
 */
export function personText({ type, openToday: today, entries }: SimulationAccountGroup, showBalances: boolean): SimulationRowText {
    const labels = PERSON_LABELS[type === "PAYABLE" ? "PAYABLE" : "RECEIVABLE"];
    // Sem lançamento, o valor ainda não está na dívida: pagá-lo não diminui o que já está em aberto.
    const recorded = entries.reduce((total, entry) => total + (entry.isRecorded ? Math.abs(entry.change) : 0), 0);
    const open = Math.max(0, today - recorded);
    const { change, amount, phrase } = debtChange(today, open);
    if (!showBalances) {
        if (change === 0) return { label: `${labels.owes} • ${phrase}`, value: amount, valueTone: "neutral" };
        // Ao pagar, sai dinheiro; ao receber, entra. Nos dois, a dívida diminui.
        const money = signedChange(type === "PAYABLE" ? change : -change);
        return { label: labels.settles, value: money.text, valueTone: money.tone };
    }

    // Só o que estava em aberto pode ser quitado.
    const isSettled = open === 0 && today > 0;
    return {
        label: isSettled ? `${labels.owed} ${formatMoney(today)}` : `${labels.owes} • ${phrase}`,
        value: isSettled ? "Quitado" : formatMoney(open),
        valueTone: isSettled ? "good" : "neutral",
        caption: isSettled ? undefined : { text: OPEN_AFTER, tone: "neutral" },
        details: [
            { label: `${labels.owes} hoje`, value: formatMoney(today) },
            // Sem cor: nas pessoas, verde e vermelho são só do dinheiro que entra ou sai.
            changeDetail({ text: capitalize(phrase), tone: "neutral" }),
            { label: OPEN_AFTER, value: formatMoney(open) },
        ],
        valueLabel: isSettled ? undefined : OPEN_AFTER,
    };
}

/** Categoria: quanto se gastou ou recebeu. Não tem saldo. */
export const categoryText = (result: number, label: string): SimulationRowText => ({
    label,
    value: formatDifference(result === 0 ? 0 : result),
    valueTone: signTone(result),
});
