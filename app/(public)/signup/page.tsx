import { ViewRenderer } from "@/components/adaptive"
import { useSignup } from "@/features/signup/hooks/use-signup"
import { SignupSearchParamsSchema } from "@/features/signup/schemas/signup.schema"
import { SignupView } from "@/features/signup/view"

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SignupPage({ searchParams }: Props) {
    const parsed = SignupSearchParamsSchema.safeParse(await searchParams)
    const callbackUrl = parsed.success ? parsed.data.callbackUrl : "/"

    return <ViewRenderer hook={useSignup} View={SignupView} data={{ callbackUrl }} />
}
