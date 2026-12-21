import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { IRecurrenceRepository } from "./recurrence-repository.interface";

export interface RecurrenceUnitOfWorkRepositories {
    categoryRepo: { resolveSubcategoryId(contextId: number, data: CategoryClassificationValues): Promise<number> };
    recurrenceRepo: IRecurrenceRepository;
}

/**
 * Unidade de trabalho da criação de recorrência: todos os repositórios recebidos
 * em `work` compartilham a mesma transação (tudo é confirmado ou tudo é desfeito).
 */
export interface IRecurrenceUnitOfWork {
    run<T>(work: (repos: RecurrenceUnitOfWorkRepositories) => Promise<T>): Promise<T>;
}
