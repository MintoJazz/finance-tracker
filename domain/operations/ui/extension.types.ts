import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import type { z } from "zod";
import type { ViewPort } from "@/types/adaptive.types";
import type { Result } from "@/types/result.types";
import type { BaseKey } from "../core/bases";
import type { IntentFlow, StepDecl } from "../core/flow";
import type { IntentKey, IntentSlices } from "../core/intents";
import type { BaseEditSteps, SummaryCard } from "../core/summary";
import type { PartialBaseSlice, PartialOperationDraft } from "../models/operation-draft.schema";
import type { OperationOptions } from "../models/operation-options.schema";

/** O que a anfitriã entrega às partes de um passo, igual em todos. */
export interface StepHost {
    options: OperationOptions;
    /** Tradução dos termos da busca de ícones, para quem deixa criar uma categoria. */
    searchTokens: (query: string) => Promise<Result<string[]>>;
    /** O passo onde um assunto é preenchido na base aberta. */
    stepOf: (subject: string) => string;
    /** As linhas opcionais das intenções oferecidas agora, para o bloco "Opcional" do computador. */
    intentRows: readonly { key: string; Row: StepComponent }[];
}

/** O que um passo recebe: o rascunho, as opções e o jeito de escrever, só na própria fatia. */
export interface StepProps extends Omit<StepHost, "stepOf"> {
    draft: PartialOperationDraft;
    setBase(patch: PartialBaseSlice): void;
    setIntentSlice<K extends IntentKey>(key: K, slice: Partial<NonNullable<IntentSlices[K]>> | null): void;
    /** Muda o que é só da base (`kind.slice`). */
    setKindSlice(patch: Record<string, unknown>): void;
    /** Vai para outro passo (a revisão e os atalhos usam). */
    goTo(stepId: string): void;
}

export type StepComponent = ComponentType<StepProps>;

/**
 * Uma tela de um passo. Um passo pode ter mais de uma tela, em qualquer viewport (a classificação
 * tem a tela de escolher e as de criar); cada tela valida o próprio pedaço do rascunho.
 */
export interface StepScreen {
    id: string;
    title: string;
    description?: string;
    /** Caminho do campo do rascunho que a tela edita (ex.: `intents.CHOOSE_CARD_INVOICE`). */
    field: string;
    /** Valida o rascunho inteiro antes de seguir; use só os campos da tela. */
    schema: z.ZodType;
    /** Desliga o "Continuar" enquanto o `schema` recusa; para a tela que já mostra o motivo. */
    requireValid?: boolean;
    /** O campo com `autoFocus` recebe o foco ao chegar na tela; sem isto, ele vai para a seção. */
    keepFieldFocus?: boolean;
    /** A tela só existe quando verdadeiro. */
    when?: (draft: PartialOperationDraft) => boolean;
    Component: StepComponent;
    submitText?: string;
}

/** As telas de um passo em cada viewport; sem `desktop`, o desktop usa as do mobile. */
export type StepScreens = { desktop?: StepScreen[]; mobile: StepScreen[] };

/** O que o painel do computador diz da operação: o título, a explicação e o botão que grava. */
export type OperationHeading = { title: string; description: string; submitText: string };

/**
 * A apresentação de uma intenção: tudo que é de tela. A regra de negócio mora em
 * `core/intents/<intenção>.ts`; a extensão só conhece a chave dela.
 */
export interface OperationExtension<K extends IntentKey = IntentKey> {
    key: K;
    flow: Omit<IntentFlow, "key">;
    /** Quando é oferecida, para quem depende das opções carregadas; toma o lugar de `flow.offerWhen`. */
    offerFor?: (draft: PartialOperationDraft, options: OperationOptions) => boolean;
    /** Como a opção aparece nos passos de `offerAt`; quem só abre pelo endereço não tem. */
    offer?: {
        label: string;
        icon: LucideIcon;
        description?: string;
        /** Pílula só no celular: no computador, o que ela liga é um campo ou uma linha opcional, sem etapa própria (`DIR-UX-016`). */
        isMobileOnly?: boolean;
    };
    /** No computador, a linha dela no bloco "Opcional" da base, enquanto for oferecida. */
    optionRow?: StepComponent;
    /** O título do painel enquanto ela está ativa, no lugar do da base. */
    heading?: (draft: PartialOperationDraft) => OperationHeading;
    steps: Record<string, StepScreens>;
    /** O cartão da intenção entra no lugar do da base na revisão. */
    replacesBaseSummary?: boolean;
    summary?: (draft: PartialOperationDraft, options: OperationOptions) => SummaryCard | null;
}

/** A apresentação de uma base: as etapas dela em cada tamanho de tela e as telas que só ela tem. */
export interface OperationBaseView<K extends BaseKey = BaseKey> {
    key: K;
    steps: Record<ViewPort, readonly StepDecl[]>;
    screens?: Record<string, StepScreens>;
    /** O título do painel, no computador. */
    heading(draft: PartialOperationDraft): OperationHeading;
    /** Onde a revisão edita o valor e a data. */
    editAt?: BaseEditSteps;
    summary?: (draft: PartialOperationDraft, options: OperationOptions) => SummaryCard | null;
}
