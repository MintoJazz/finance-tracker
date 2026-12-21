import "server-only";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { makeInstallmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeListInstallments } from "./use-cases/list-installments.use-case";

const installmentQueries = makeInstallmentQueries({ toSubcategoryOption });

export const listInstallments = makeListInstallments({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listInstallments: installmentQueries.listInstallments,
});
