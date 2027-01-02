"use client"

import * as React from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"

const LENGTH = 6

type CodeInputProps = Omit<React.ComponentProps<typeof InputOTP>, "maxLength" | "pattern" | "render" | "children">

/** Código de 6 dígitos: teclado numérico, colar e preenchimento automático do celular. */
export function CodeInput(props: CodeInputProps) {
  return (
    <InputOTP {...props} maxLength={LENGTH} pattern={REGEXP_ONLY_DIGITS} aria-label="Código de 6 dígitos" containerClassName="justify-center">
      <InputOTPGroup>
        {Array.from({ length: LENGTH }, (_, index) => (
          <InputOTPSlot key={index} index={index} aria-invalid={props["aria-invalid"]} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
