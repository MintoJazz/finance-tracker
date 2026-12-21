import { prisma } from "@/lib/server/prisma";
import type { PrismaClient } from "@/prisma/generated/prisma/client";
import type { bindCategoryRepository } from "@/domain/categories/infra/instances";
import type {
    IRecurrenceUnitOfWork,
    RecurrenceUnitOfWorkRepositories,
} from "../../application/interfaces/recurrence-uow.interface";
import type { bindRecurrenceRepository } from "@/domain/recurrences/infra/instances";

export class RecurrencePrismaUnitOfWork implements IRecurrenceUnitOfWork {
    constructor(
        private readonly bindCategories: typeof bindCategoryRepository,
        private readonly bindRecurrences: typeof bindRecurrenceRepository,
        private readonly prismaClient: PrismaClient = prisma,
    ) {}

    async run<T>(
        work: (repos: RecurrenceUnitOfWorkRepositories) => Promise<T>
    ): Promise<T> {
        return this.prismaClient.$transaction(async (tx) =>
            work({
                categoryRepo: this.bindCategories(tx),
                recurrenceRepo: this.bindRecurrences(tx),
            })
        );
    }
}
