import { notFound, redirect } from "next/navigation";
import { installmentHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberta direto, a troca de categoria do painel leva à mesma ação na página do parcelamento. */
export default async function ChangeInstallmentCategoryPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${installmentHref(params.data.id)}/change-category`);
}
