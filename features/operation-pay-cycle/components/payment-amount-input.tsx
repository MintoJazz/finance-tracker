"use client";

import * as React from "react";
import { MoneyInput, type MoneyInputProps } from "@/components/form";

const selectAll = ({ currentTarget }: React.SyntheticEvent<HTMLInputElement>) => currentTarget.select();

export type PaymentAmountInputProps = Omit<MoneyInputProps, "onChange" | "onFocus" | "onClick"> & { onChange: (value: number) => void };

/** O valor já vem preenchido: ao entrar no campo ele fica selecionado, e digitar o substitui. */
export function PaymentAmountInput({ onChange, ...props }: PaymentAmountInputProps) {
    return <MoneyInput {...props} onChange={(value) => onChange(value ?? 0)} onFocus={selectAll} onClick={selectAll} />;
}
