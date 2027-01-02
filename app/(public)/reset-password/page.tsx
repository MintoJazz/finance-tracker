import { ViewRenderer } from "@/components/adaptive"
import { useResetPassword } from "@/features/reset-password/hooks/use-reset-password"
import { ResetPasswordView } from "@/features/reset-password/view"

export default function ResetPasswordPage() {
    return <ViewRenderer hook={useResetPassword} View={ResetPasswordView} data={{}} />
}
