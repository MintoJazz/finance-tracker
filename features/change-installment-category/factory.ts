import "server-only";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { bindCategoryRepository, categoryQueries } from "@/domain/categories/infra/instances";
import { bindInstallmentRepository, makeInstallmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeChangeInstallmentCategory } from "./use-cases/change-installment-category.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";

const installmentQueries = makeInstallmentQueries({ toSubcategoryOption });

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveCategoryOptions: categoryQueries.listActiveCategoryOptions,
    listActiveSubcategoryOptions: categoryQueries.listActiveSubcategoryOptions,
});

export const changeInstallmentCategory = makeChangeInstallmentCategory({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            return {
                findByIdAndContextId: installments.findByIdAndContextId,
                listParcelsStatus: installments.listParcelsStatus,
                changeCategory: installments.changeCategory,
                resolveSubcategoryId: bindCategoryRepository(client).resolveSubcategoryId,
            };
        },
    ),
});
