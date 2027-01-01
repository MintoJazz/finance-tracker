import type { ReactNode } from "react";
import { EntityDrawer } from "@/components/entity-drawer";
import { CardHeader } from "@/components/ui/card";
import type { PlannerSimulation, PlannerSimulationCategory } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";
import {
    groupSimulation,
    walletEntries,
    type SimulationAccountEntry,
    type SimulationAccountGroup,
    type SimulationCategoryGroup,
} from "./simulation-groups";
import {
    AWAITING_RECEIPT,
    entrySupport,
    SignedMoney,
    SimulationItem,
    SimulationRow,
    ToneText,
    type SimulationLayout,
} from "./simulation-row";
import { SimulationWalletsRow } from "./simulation-wallets";
import { cardText, categoryText, personEntryText, personText } from "./simulation-wording";

const EFFECT_LABELS: Record<PlannerSimulationCategory["effect"], string> = {
    EXPENSE: "Gasto",
    INCOME: "Receita",
    RELIEF: "Reembolso",
};

const cardEffect = ({ change }: SimulationAccountEntry) => (change < 0 ? "Aumenta a dívida" : "Paga a fatura");

/** Explica por que o ciclo não diminui o que está em aberto. */
const personEffect = ({ isRecorded }: SimulationAccountEntry) => (isRecorded ? undefined : "Ainda não lançada");

interface Props {
    simulation: PlannerSimulation;
    /** Mostra em cada linha o que fica e o valor de hoje; sem isso, só a mudança. A categoria não tem saldo. */
    showBalances: boolean;
    layout: SimulationLayout;
}

/**
 * O que os escolhidos mudam, uma seção por tipo, porque cada um responde a uma pergunta: quanto sobra nas
 * carteiras, quanto limite fica no cartão, quem ainda deve a quem e quanto entra ou sai na categoria.
 *
 * Linha × painel (DIR-UX-012); o painel é o extrato que a linha abre
 * - Meta: a mudança em palavras, no cartão ("Libera limite") e na pessoa ("Você paga"); na carteira, o saldo de hoje
 * - Valor: só número ou "Quitado"; com os saldos, o que fica; sem eles e na categoria, a mudança
 * - Imagem/cor: sem imagem, para o nome caber; cor pelo significado (limite que libera é bom; na pessoa, o dinheiro que sai é ruim), sempre com sinal ou palavra
 * - Cabeçalho do grupo: carteiras, cartões, pessoas ou categorias
 * - Só exceção: saldo das carteiras que fica negativo e gasto que aguarda a confirmação do recebimento
 * - Só no painel: valor de hoje, dívida total do cartão, cobranças e lançamentos, efeito, previsto ou lançado, vencimento e, no cartão, se o ciclo paga ou aumenta a dívida
 */
export function SimulationAccounts({ simulation, showBalances, layout }: Props) {
    const { accounts, categories } = groupSimulation(simulation);
    const hasWallets = walletEntries(simulation).length > 0;
    if (!hasWallets && accounts.length + categories.length === 0) return null;

    const isCard = ({ type }: SimulationAccountGroup) => type === "CREDIT";
    const rowProps = { showBalances, layout };
    const Section = layout === "drawer" ? EntitySection : BandSection;

    const sections = (
        <>
            <Section label="Carteiras">
                {hasWallets ? [<SimulationWalletsRow key="wallets" simulation={simulation} {...rowProps} />] : []}
            </Section>
            <Section label="Cartões">
                {accounts.filter(isCard).map((group) => (
                    <AccountRow key={group.key} group={group} {...rowProps} />
                ))}
            </Section>
            <Section label="Pessoas">
                {accounts
                    .filter((group) => !isCard(group))
                    .map((group) => (
                        <AccountRow key={group.key} group={group} {...rowProps} />
                    ))}
            </Section>
            <Section label="Categorias">
                {categories.map((group) => (
                    <CategoryRow key={group.key} group={group} layout={layout} />
                ))}
            </Section>
        </>
    );
    // Na gaveta, cada seção é uma caixa solta; na lateral, as faixas formam um bloco só.
    return layout === "drawer" ? sections : <div>{sections}</div>;
}

interface SectionProps {
    label: string;
    children: ReactNode[];
}

/** Gaveta: caixa com o rótulo fora, como as outras seções dela. */
function EntitySection({ label, children }: SectionProps) {
    if (children.length === 0) return null;

    return (
        <EntityDrawer.Section label={label}>
            <div className="divide-y divide-border">{children}</div>
        </EntityDrawer.Section>
    );
}

/** Lateral: faixa de ponta a ponta. */
function BandSection({ label, children }: SectionProps) {
    if (children.length === 0) return null;

    return (
        <section aria-label={label} className="border-b border-border last:border-b-0">
            <CardHeader className="px-(--row-px,0.75rem)">
                <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
            </CardHeader>
            <div className="divide-y divide-border">{children}</div>
        </section>
    );
}

interface AccountRowProps {
    group: SimulationAccountGroup;
    showBalances: boolean;
    layout: SimulationLayout;
}

function AccountRow({ group, showBalances, layout }: AccountRowProps) {
    const isCard = group.type === "CREDIT";

    return (
        <SimulationRow rowKey={group.key} name={group.target.name} text={(isCard ? cardText : personText)(group, showBalances)} layout={layout}>
            {group.entries.map((entry) => (
                <SimulationItem
                    key={entry.key}
                    title={entry.step.cycle.title}
                    value={isCard ? formatMoney(entry.step.amount) : <PersonEntryMoney type={group.type} entry={entry} />}
                    support={entrySupport(entry, isCard ? cardEffect(entry) : personEffect(entry))}
                />
            ))}
        </SimulationRow>
    );
}

function PersonEntryMoney({ type, entry }: { type: SimulationAccountGroup["type"]; entry: SimulationAccountEntry }) {
    const { text, tone } = personEntryText(type, entry);
    return <ToneText tone={tone}>{text}</ToneText>;
}

function CategoryRow({ group, layout }: { group: SimulationCategoryGroup; layout: SimulationLayout }) {
    const { key: rowKey, target, result, entries } = group;
    const label = entries.some(({ isOnReceipt }) => isOnReceipt) ? AWAITING_RECEIPT : "Resultado";

    return (
        <SimulationRow rowKey={rowKey} name={target?.name ?? "A classificar"} text={categoryText(result, label)} layout={layout}>
            {entries.map((entry) => (
                <SimulationItem
                    key={entry.key}
                    title={entry.step.cycle.title}
                    value={<SignedMoney value={entry.amount} />}
                    support={entrySupport(entry, EFFECT_LABELS[entry.effect], entry.isOnReceipt)}
                />
            ))}
        </SimulationRow>
    );
}
