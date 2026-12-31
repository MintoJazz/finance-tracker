import "server-only";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindInstallmentRepository, installmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { bindWalletRepository, walletQueries } from "@/domain/wallets/infra/instances";
import { makeRunInTransaction } from "@/lib/server/run-in-transaction";
import { makeUpdateInstallment } from "./use-cases/update-installment.use-case";
import { makeGetFormOptions } from "./use-cases/get-form-options.use-case";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const getFormOptions = makeGetFormOptions({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    listActiveWallets: walletQueries.listActiveWallets,
});

export const updateInstallment = makeUpdateInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    runInTransaction: makeRunInTransaction(
        (client) => {
            const installments = bindInstallmentRepository(client);
            const { findSettlementRule, saveSettlementRule, deleteSettlementRules } = bindAgreementRepository(client);
            return {
                findByIdAndContextId: installments.findByIdAndContextId,
                updateName: installments.updateName,
                findWallet: bindWalletRepository(client).findByIdAndContextId,
                findSettlementRule,
                saveSettlementRule,
                deleteSettlementRules,
            };
        },
    ),
});
