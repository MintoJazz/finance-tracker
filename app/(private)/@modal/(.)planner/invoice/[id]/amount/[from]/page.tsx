import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getInvoiceAmount } from "@/features/define-invoice-amount/factory";
import { InvoiceAmountParamsSchema } from "@/features/define-invoice-amount/schemas/define-invoice-amount.schema";
import { InvoiceAmountModalConfig } from "@/features/define-invoice-amount/view";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string; from: string }>;
}

export default async function InvoiceAmountModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = InvoiceAmountParamsSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const invoiceRef = { cardId: params.data.id, from: params.data.from };

    const invoice = await getInvoiceAmount(session, invoiceRef);
    if (!invoice.success) {
        console.error("[InvoiceAmountModalPage] Falha ao carregar fatura:", invoice.error);
        return <ErrorView title="Erro ao abrir a fatura" error={invoice.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            key={`${invoiceRef.cardId}-${invoiceRef.from}`}
            initialViewport={initialViewport}
            data={{ invoiceRef, invoice: invoice.data }}
            {...InvoiceAmountModalConfig}
        />
    );
}
