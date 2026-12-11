"use client";

import React, { useMemo, useState } from "react";
import {
    Monitor,
    Smartphone,
    RotateCcw,
    Eye,
    EyeOff,
    Copy,
    SlidersHorizontal,
    Code2,
    Wallet,
    CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import {
    MOCK_WALLET_STATEMENT,
    MOCK_CARD_STATEMENT,
} from "../../infra/mock/movement-statement.mock";
import { StatementTable } from "../components/statement-table";
import { StatementList } from "../components/statement-list";
import { WalletMovementSearch } from "../components/wallet-movement-search";
import type { DataTableRowAction } from "@/components/data-table";

type ViewportMode = "desktop" | "mobile";
type StateMode = "data" | "empty" | "loading";
/** Qual extrato de exemplo carregar. Só escolhe os dados: os componentes não recebem contexto. */
type Sample = "wallet" | "card";

const SAMPLES = { wallet: MOCK_WALLET_STATEMENT, card: MOCK_CARD_STATEMENT } as const;

export function StatementPlaygroundView() {
    const [sample, setSample] = useState<Sample>("wallet");
    const [viewport, setViewport] = useState<ViewportMode>("desktop");
    const [stateMode, setStateMode] = useState<StateMode>("data");
    const [searchTerm, setSearchTerm] = useState<string | undefined>("");
    const [includeReversed, setIncludeReversed] = useState<boolean>(true);
    const [selectedEntry, setSelectedEntry] = useState<MovementListItem | null>(null);

    const rawEntries = SAMPLES[sample].page.data;

    // Filtragem em memória
    const filteredEntries = useMemo(() => {
        if (stateMode === "empty") return [];

        return rawEntries.filter((item) => {
            if (!includeReversed && item.isReversed) {
                return false;
            }
            if (!searchTerm || !searchTerm.trim()) {
                return true;
            }
            const term = searchTerm.toLowerCase();
            return (
                item.title.toLowerCase().includes(term) ||
                (item.counterpart.name &&
                    item.counterpart.name.toLowerCase().includes(term))
            );
        });
    }, [rawEntries, stateMode, includeReversed, searchTerm]);

    // Ações para a tabela
    const rowActions: DataTableRowAction<MovementListItem, unknown>[] = useMemo(
        () => [
            {
                id: "inspect-json",
                label: "Inspecionar JSON",
                icon: Code2,
                onClick: ({ item: entry }) => {
                    setSelectedEntry(entry);
                    toast.add({
                        title: "Lançamento Selecionado",
                        description: `Lançamento #${entry.entryId} selecionado no inspetor.`,
                        type: "info",
                    });
                },
            },
            {
                id: "copy-id",
                label: "Copiar ID da transação",
                icon: Copy,
                onClick: ({ item: entry }) => {
                    navigator.clipboard.writeText(String(entry.id));
                    toast.add({
                        title: "Copiado",
                        description: "ID copiado para a área de transferência!",
                        type: "success",
                    });
                },
            },
            {
                id: "reverse",
                label: "Estornar lançamento",
                icon: RotateCcw,
                variant: "destructive",
                disabled: ({ item }) => item.isReversed,
                onClick: ({ item: entry }) => {
                    toast.add({
                        title: "Simulação de Estorno",
                        description: `Simulando estorno do lançamento #${entry.id}`,
                        type: "warning",
                    });
                },
            },
        ],
        []
    );

    return (
        <div className="flex flex-col w-full min-h-screen bg-background text-foreground pb-12">
            {/* Cabeçalho do Playground */}
            <div className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-20 px-4 sm:px-6 py-4">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <SlidersHorizontal className="size-5 text-primary" />
                            <h1 className="text-lg font-bold tracking-tight">
                                Playground de Extratos Genéricos
                            </h1>
                            <Badge variant="outline" className="text-[10px] uppercase">
                                UI Preview
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Validação visual do contrato <code>MovementListItem</code>: os mesmos
                            componentes para qualquer conta, sem saber qual é.
                        </p>
                    </div>

                    {/* Extrato de exemplo e viewport */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Extrato de exemplo */}
                        <div className="inline-flex items-center rounded-lg border border-border p-0.5 bg-muted/40">
                            <Button
                                type="button"
                                variant={sample === "wallet" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => {
                                    setSample("wallet");
                                    setSelectedEntry(null);
                                }}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <Wallet className="size-3.5" />
                                Carteiras
                            </Button>
                            <Button
                                type="button"
                                variant={sample === "card" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => {
                                    setSample("card");
                                    setSelectedEntry(null);
                                }}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <CreditCard className="size-3.5" />
                                Cartões
                            </Button>
                        </div>

                        {/* Seletor de Viewport */}
                        <div className="inline-flex items-center rounded-lg border border-border p-0.5 bg-muted/40">
                            <Button
                                type="button"
                                variant={viewport === "desktop" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => setViewport("desktop")}
                                className="h-7 px-2.5 text-xs gap-1.5"
                                title="Viewport Tabela (Desktop)"
                            >
                                <Monitor className="size-3.5" />
                                Tabela
                            </Button>
                            <Button
                                type="button"
                                variant={viewport === "mobile" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => setViewport("mobile")}
                                className="h-7 px-2.5 text-xs gap-1.5"
                                title="Viewport Lista (Mobile)"
                            >
                                <Smartphone className="size-3.5" />
                                Lista
                            </Button>
                        </div>

                        {/* Seletor de Estado */}
                        <div className="inline-flex items-center rounded-lg border border-border p-0.5 bg-muted/40">
                            <Button
                                type="button"
                                variant={stateMode === "data" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => setStateMode("data")}
                                className="h-7 px-2 text-xs"
                            >
                                Dados
                            </Button>
                            <Button
                                type="button"
                                variant={stateMode === "empty" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => setStateMode("empty")}
                                className="h-7 px-2 text-xs"
                            >
                                Vazio
                            </Button>
                            <Button
                                type="button"
                                variant={stateMode === "loading" ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => setStateMode("loading")}
                                className="h-7 px-2 text-xs"
                            >
                                Skeleton
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Conteúdo Principal do Playground */}
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6 flex flex-col lg:flex-row gap-6 items-start">
                {/* Seção Esquerda: Extrato Renderizado */}
                <div className="flex-1 w-full min-w-0 flex flex-col gap-4">
                    {/* Barra de Filtros e Busca */}
                    <div className="flex flex-wrap items-center gap-3">
                        <WalletMovementSearch
                            value={searchTerm}
                            onChange={(val) => setSearchTerm(val)}
                            className="flex-1 min-w-[200px]"
                        />
                        <Toggle
                            size="sm"
                            variant="outline"
                            pressed={includeReversed}
                            onPressedChange={setIncludeReversed}
                            className="text-xs gap-1.5 shrink-0 h-9"
                        >
                            {includeReversed ? (
                                <Eye className="size-3.5" />
                            ) : (
                                <EyeOff className="size-3.5 text-muted-foreground" />
                            )}
                            Incluir estornadas
                        </Toggle>
                    </div>

                    {/* Visualização de Tabela ou Lista */}
                    <div className="w-full bg-card rounded-xl border border-border p-4 shadow-sm min-w-0 overflow-hidden">
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-semibold tracking-tight">
                                    {sample === "wallet"
                                        ? "Extrato de Carteira"
                                        : "Extrato da Fatura"}
                                </h2>
                                <Badge variant="secondary" className="text-xs">
                                    {filteredEntries.length} itens
                                </Badge>
                            </div>
                            <span className="text-xs text-muted-foreground">
                                Renderizando: <strong>{viewport === "desktop" ? "StatementTable" : "StatementList"}</strong>
                            </span>
                        </div>

                        {viewport === "desktop" ? (
                            <StatementTable
                                data={filteredEntries}
                                isLoading={stateMode === "loading"}
                                rowActions={rowActions}
                                hasFilters={Boolean(searchTerm) || !includeReversed}
                                onClearFilters={() => {
                                    setSearchTerm("");
                                    setIncludeReversed(true);
                                    setStateMode("data");
                                }}
                            />
                        ) : (
                            <div className="max-w-md mx-auto border-x border-border/60 bg-background/50 rounded-lg p-1">
                                <StatementList
                                    items={filteredEntries}
                                    isLoading={stateMode === "loading"}
                                    onSelectItem={(item) => {
                                        setSelectedEntry(item);
                                        toast.add({
                                            title: "Lançamento Selecionado",
                                            description: `Selecionado: "${item.title}"`,
                                            type: "info",
                                        });
                                    }}
                                    hasFilters={Boolean(searchTerm) || !includeReversed}
                                    onClearFilters={() => {
                                        setSearchTerm("");
                                        setIncludeReversed(true);
                                        setStateMode("data");
                                    }}
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Seção Direita: Painel Inspetor do Modelo de Dados */}
                <div className="w-full lg:w-96 shrink-0 flex flex-col gap-3 sticky top-24">
                    <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-border">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <Code2 className="size-4 text-primary" />
                                <span>Inspetor de Dados Puros</span>
                            </div>
                            {selectedEntry && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedEntry(null)}
                                    className="h-6 px-1.5 text-[11px] text-muted-foreground"
                                >
                                    Limpar
                                </Button>
                            )}
                        </div>

                        <p className="text-[11px] text-muted-foreground mb-3">
                            {selectedEntry
                                ? `Inspeção do lançamento #${selectedEntry.id}:`
                                : "Clique em 'Inspecionar JSON' na tabela ou selecione um item na lista mobile para auditar o objeto de dados."}
                        </p>

                        <div className="bg-muted/40 rounded-lg p-3 text-[11px] font-mono overflow-auto max-h-[460px] border border-border/50">
                            {selectedEntry ? (
                                <pre className="whitespace-pre-wrap break-all text-xs">
                                    {JSON.stringify(selectedEntry, null, 2)}
                                </pre>
                            ) : (
                                <div className="text-muted-foreground italic text-center py-8">
                                    Nenhum item selecionado.
                                </div>
                            )}
                        </div>

                        {selectedEntry && (
                            <div className="mt-3 pt-3 border-t border-border flex flex-col gap-1.5 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Natureza:</span>
                                    <Badge variant="outline" className="text-[10px]">
                                        {selectedEntry.kind} · {selectedEntry.typeLabel}
                                    </Badge>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Efeito na conta:</span>
                                    <Badge
                                        variant="outline"
                                        className={cn(
                                            "text-[10px]",
                                            selectedEntry.favorable
                                                ? "text-emerald-500 border-emerald-500/30"
                                                : "text-muted-foreground"
                                        )}
                                    >
                                        {selectedEntry.effect}
                                        {selectedEntry.favorable ? " · favorável" : ""}
                                    </Badge>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Contraparte:</span>
                                    <Badge variant="secondary" className="text-[10px]">
                                        {selectedEntry.counterpart.account ?? "nenhuma"}
                                        {selectedEntry.counterpart.relation
                                            ? ` · ${selectedEntry.counterpart.relation}`
                                            : ""}
                                    </Badge>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Appearance:</span>
                                    <span className="text-[11px] font-mono">
                                        {selectedEntry.counterpart.appearance
                                            ? JSON.stringify(selectedEntry.counterpart.appearance)
                                            : "null (usa o mapa fixo)"}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default StatementPlaygroundView;
