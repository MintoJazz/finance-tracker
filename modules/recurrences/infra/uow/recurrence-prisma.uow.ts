import { prisma } from "@/lib/server/prisma";
import type { PrismaClient } from "@/prisma/generated/prisma/client";
import type { bindCategoryRepository } from "@/domain/categories/infra/instances";
import type {
    IRecurrenceUnitOfWork,
    RecurrenceUnitOfWorkRepositories,
} from "../../application/interfaces/recurrence-uow.interface";
import { RecurrencePrismaRepository } from "@/domain/recurrences/infra/repositories/recurrence-prisma.repository";

export class RecurrencePrismaUnitOfWork implements IRecurrenceUnitOfWork {
    constructor(
        private readonly bindCategories: typeof bindCategoryRepository,
        private readonly prismaClient: PrismaClient = prisma,
    ) {}

    async run<T>(
        work: (repos: RecurrenceUnitOfWorkRepositories) => Promise<T>
    ): Promise<T> {
        return this.prismaClient.$transaction(async (tx) =>
            work({
                categoryRepo: this.bindCategories(tx),
                recurrenceRepo: new RecurrencePrismaRepository(tx),
            })
        );
    }
}
