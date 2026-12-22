import type { WizardStep } from "@/components/wizard"
import type { SignupInput } from "@/features/signup/schemas/signup.schema"
import { accountStep } from "./account.step"
import { profileStep } from "./profile.step"
import { reviewStep } from "./review.step"

export const signupSteps: WizardStep<SignupInput>[] = [accountStep, profileStep, reviewStep]
