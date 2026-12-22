import { ViewRenderer } from "@/components/adaptive";
import { useLogin } from "@/features/login/hooks/use-login";
import { LoginView } from "@/features/login/view";

export default function LoginPage() {
    return <ViewRenderer hook={useLogin} View={LoginView} data={{}} />;
}
