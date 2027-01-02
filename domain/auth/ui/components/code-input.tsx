"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const LENGTH = 6

interface CodeInputProps {
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  disabled?: boolean
}

/**
 * Código de 6 dígitos. É um campo só, transparente, sobre seis casas desenhadas: colar, apagar e o
 * preenchimento automático do celular funcionam como em qualquer campo, e o teclado é o numérico.
 */
export function CodeInput({ value, onChange, invalid = false, disabled = false }: CodeInputProps) {
  const [focused, setFocused] = React.useState(false)
  const active = Math.min(value.length, LENGTH - 1)

  return (
    <div className={cn("relative", disabled && "opacity-50")}>
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: LENGTH }, (_, index) => (
          <div
            key={index}
            className={cn(
              "flex h-11 items-center justify-center rounded-lg border border-input text-xl font-semibold tabular-nums transition-colors dark:bg-input/30",
              focused && index === active && "border-ring ring-3 ring-ring/50",
              invalid && "border-destructive",
            )}
          >
            {value[index]}
          </div>
        ))}
      </div>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        aria-label="Código de 6 dígitos"
        aria-invalid={invalid}
        // 16px evita o zoom do iOS; o cursor e o texto ficam invisíveis porque as casas já os mostram.
        className="absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  )
}
