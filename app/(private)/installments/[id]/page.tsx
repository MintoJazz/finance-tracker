import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { InstallmentFactory } from "@/modules/installments/infra/factories/installment.factory";
import { InstallmentCycleFiltersSchema } from "@/modules/installments/models/schemas/installment-cycles.schema";
import { InstallmentProfileConfig } from "@/modules/installments/ui/views/installment-profile";

interface Props {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ offset?: string }>;
}

export default async function InstallmentProfilePage(props: Props) {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const balanceId = params.data.id;

    const installmentResult =
        await InstallmentFactory.makeGetInstallmentByIdUseCase().execute({ session, balanceId });

    if (!installmentResult.success) {
        console.error(
            `[InstallmentProfilePage] Falha ao carregar o parcelamento ${balanceId}:`,
            installmentResult.error
        );
        // O resultado não tem código de erro: "não existe" só se distingue pela mensagem.
        if (installmentResult.error === "Parcelamento não encontrado.") notFound();
        return <ErrorView title="Erro ao carregar parcelamento" error={installmentResult.error} />;
    }

    const filters = InstallmentCycleFiltersSchema.safeParse(await props.searchParams);

    const cyclesResult = await InstallmentFactory.makeGetInstallmentCyclesUseCase().execute({
        session,
        balanceId,
        filters: filters.success ? filters.data : undefined,
    });

    if (!cyclesResult.success) {
        console.error(
            `[InstallmentProfilePage] Falha ao carregar as parcelas de ${balanceId}:`,
            cyclesResult.error
        );
    }

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                installment: installmentResult.data,
                cycles: cyclesResult.success ? cyclesResult.data : null,
                cyclesError: cyclesResult.success ? null : cyclesResult.error,
            }}
            {...InstallmentProfileConfig}
        />
    );
}
