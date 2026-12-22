"use client"

import type { UseFormReturn } from "react-hook-form"
import { ControlledField, Form } from "@/components/form"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { LoginInput } from "@/features/login/schemas/login.schema"

interface LoginFormProps {
    form: UseFormReturn<LoginInput>
    onSubmit: (data: LoginInput) => void
}

export function LoginForm({ form, onSubmit }: LoginFormProps) {
    return (
        <Form id="login-form" form={form} onSubmit={onSubmit} submitText="Login">
            <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <ControlledField name="email">
                    <Input id="email" type="email" placeholder="m@example.com" autoComplete="email" />
                </ControlledField>
            </Field>

            <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <ControlledField name="password">
                    <Input id="password" type="password" placeholder="••••••••" autoComplete="current-password" />
                </ControlledField>
            </Field>
        </Form>
    )
}
