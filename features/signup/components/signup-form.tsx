"use client"

import {
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStepContent,
  WizardStepHeader,
} from "@/components/wizard"
import type { SignupInput } from "@/features/signup/schemas/signup.schema"
import { signupSteps } from "./signup-steps"

interface SignupFormProps {
  onSubmit: (data: SignupInput) => void | Promise<void>
}

export function SignupForm({ onSubmit }: SignupFormProps) {
  return (
    <div className="w-full">
      <Wizard<SignupInput>
        steps={signupSteps}
        onComplete={onSubmit}
        pruneInactive={true}
        className="flex flex-col gap-6"
      >
        <WizardProgress />
        <div className="space-y-4">
          <WizardStepHeader />
          <WizardStepContent />
        </div>
        <div>
          <WizardActions />
        </div>
      </Wizard>
    </div>
  )
}
