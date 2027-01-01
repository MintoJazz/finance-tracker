"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { z } from "zod";
import { EntityIcon, getEntityColorTheme } from "@/components/entity-avatar";
import { MoneyInput } from "@/components/form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { defineStep, useWizard } from "@/components/wizard";
import { BaseSliceSchema, type PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useChosenAccount } from "./account.step";

export const amountSchema = z.object({ base: BaseSliceSchema.pick({ amount: true }) });

function AmountCard({ options, value, onChange }: { options: OperationOptions; value?: number; onChange: (value: number | undefined) => void }) {
    const { goTo, steps } = useWizard<PartialOperationDraft>();
    const account = useChosenAccount(options);
    const canChangeAccount = steps.some((step) => step.id === "account");
    const theme = getEntityColorTheme(account?.color);

    return (
        <div className="mx-auto w-full max-w-sm py-1">
            <Card className="border-border/70 bg-card/70 shadow-xs">
                {account && (
                    <CardHeader className="flex flex-row items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div
                                style={theme.style}
                                className={cn("flex size-7 shrink-0 items-center justify-center rounded-md border", theme.palette ? cn(theme.palette.bg, theme.palette.text, theme.palette.border ?? "border-border/40") : "border-border/40 bg-muted text-foreground")}
                            >
                                <EntityIcon name={account.icon ?? (account.kind === "CREDIT" ? "CreditCard" : "Wallet")} className="size-3.5 shrink-0" />
                            </div>
                            <div className="flex min-w-0 flex-col">
                                <CardTitle className="truncate text-xs font-semibold leading-tight sm:text-sm">{account.name}</CardTitle>
                                <CardDescription className="truncate text-[11px] leading-tight">{account.subtitle}</CardDescription>
                            </div>
                        </div>
                        {canChangeAccount && (
                            <button type="button" onClick={() => goTo("account")} className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                                <span>Alterar</span>
                                <ChevronRight className="size-3" />
                            </button>
                        )}
                    </CardHeader>
                )}
                <CardContent className="flex flex-col items-center justify-center gap-1.5 px-4 py-5">
                    <span className="select-none text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Digite o valor</span>
                    <MoneyInput
                        value={value}
                        onChange={onChange}
                        autoFocus
                        className="w-full border-0 bg-transparent text-center font-mono text-3xl font-bold tabular-nums tracking-tight text-foreground outline-none placeholder:text-muted-foreground/40 focus:outline-none focus:ring-0"
                    />
                </CardContent>
                {account && (
                    <CardFooter className="flex items-center justify-between px-3.5 py-2 text-[11px]">
                        <span className="text-muted-foreground">{account.kind === "CREDIT" ? "Limite disponível" : "Saldo disponível"}</span>
                        <span className="font-mono font-semibold tabular-nums text-foreground">{formatMoney(account.balance)}</span>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}

/** Passo base do celular: o valor, com o saldo ou o limite da conta escolhida ao lado. */
export function amountSteps(options: OperationOptions) {
    return [
        defineStep<typeof amountSchema, PartialOperationDraft>({
            id: "amount",
            title: "Valor",
            description: "Qual é o valor desta movimentação?",
            schema: amountSchema,
            fields: [{ name: "base.amount", children: (_ctx, field) => <AmountCard options={options} value={field.value as number | undefined} onChange={field.onChange} /> }],
        }),
    ];
}
