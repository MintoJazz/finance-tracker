import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { IInstallmentRepository } from "./installment-repository.interface";

export interface InstallmentUnitOfWorkRepositories {
    agreementRepo: { saveSettlementRule(rule: NewSettlementRuleVersion): Promise<void> };
    categoryRepo: { resolveSubcategoryId(contextId: number, data: CategoryClassificationValues): Promise<number> };
    installmentRepo: IInstallmentRepository;
}

/**
 * Unidade de trabalho da criação de parcelamento: todos os repositórios recebidos
 * em `work` compartilham a mesma transação (tudo é confirmado ou tudo é desfeito).
 */
export interface IInstallmentUnitOfWork {
    run<T>(work: (repos: InstallmentUnitOfWorkRepositories) => Promise<T>): Promise<T>;
}
