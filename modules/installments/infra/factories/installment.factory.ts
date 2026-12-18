import { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { IContextMemberRepository } from "@/modules/space/application/interfaces/context-member-repository.interface";
import { GetSpaceAccessUseCase } from "@/modules/space/application/use-cases/get-acess.use-case";
import { PrismaContextMembersRepository } from "@/modules/space/infra/repositories/context-members-prisma.repository";
import { IInstallmentQueries } from "../../application/interfaces/installment-queries.interface";
import { CategoryPrismaQueries } from "@/modules/categories/infra/repositories/category-prisma.queries";
import { makeCardQueries } from "@/domain/cards/infra/instances";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { hasEntriesAfter, resolveEffectiveRule, sumEffectiveAmount } from "@/modules/agreements/application/services/agreement-ledger";
import { ICategoryQueries } from "@/modules/categories/application/interfaces/category-queries.interface";
import { IInstallmentUnitOfWork } from "../../application/interfaces/installment-uow.interface";
import { AdjustInstallmentDeadlinesUseCase } from "../../application/use-cases/adjust-installment-deadlines.use-case";
import { AdjustInstallmentValuesUseCase } from "../../application/use-cases/adjust-installment-values.use-case";
import { ChangeInstallmentCardUseCase } from "../../application/use-cases/change-installment-card.use-case";
import { ChangeInstallmentCategoryUseCase } from "../../application/use-cases/change-installment-category.use-case";
import { CreateInstallmentUseCase } from "../../application/use-cases/create-installment.use-case";
import { GetContextInstallmentsUseCase } from "../../application/use-cases/get-context-installments.use-case";
import { GetInstallmentByIdUseCase } from "../../application/use-cases/get-installment-by-id.use-case";
import { GetInstallmentFormOptionsUseCase } from "../../application/use-cases/get-installment-form-options.use-case";
import { UpdateInstallmentNameUseCase } from "../../application/use-cases/update-installment-name.use-case";
import { MockGetInstallmentCyclesUseCase } from "../mock/installment-cycles.mock";
import { InstallmentPrismaQueries } from "../repositories/installment-prisma.queries";
import { InstallmentPrismaUnitOfWork } from "../uow/installment-prisma.uow";
import type { EntityOption } from "@/types/entity.types";

type CardOptions = { listCardOptions(contextId: number): Promise<EntityOption[]> };

export class InstallmentFactory {
    private static readonly installmentQueries: IInstallmentQueries =
        new InstallmentPrismaQueries();
    private static readonly categoryQueries: ICategoryQueries =
        new CategoryPrismaQueries();
    private static readonly cardQueries: CardOptions =
        makeCardQueries(balanceAmountQueries.sumByBalance, { sumEffectiveAmount, hasEntriesAfter, resolveEffectiveRule });
    private static readonly installmentUow: IInstallmentUnitOfWork =
        new InstallmentPrismaUnitOfWork();
    private static readonly memberRepository: IContextMemberRepository =
        new PrismaContextMembersRepository();
    private static readonly spaceAccessProvider: ISpaceAccessProvider =
        new GetSpaceAccessUseCase(this.memberRepository);

    public static readonly makeGetContextInstallmentsUseCase = () =>
        new GetContextInstallmentsUseCase(
            this.installmentQueries,
            this.spaceAccessProvider
        );

    public static readonly makeGetInstallmentByIdUseCase = () =>
        new GetInstallmentByIdUseCase(
            this.installmentQueries,
            this.spaceAccessProvider
        );

    // Mock até o `connect-backend` (DIR-ARQ-012).
    public static readonly makeGetInstallmentCyclesUseCase = () =>
        new MockGetInstallmentCyclesUseCase(this.makeGetInstallmentByIdUseCase());

    public static readonly makeCreateInstallmentUseCase = () =>
        new CreateInstallmentUseCase(this.installmentUow, this.spaceAccessProvider);

    public static readonly makeUpdateInstallmentNameUseCase = () =>
        new UpdateInstallmentNameUseCase(
            this.installmentUow,
            this.spaceAccessProvider
        );

    public static readonly makeChangeInstallmentCategoryUseCase = () =>
        new ChangeInstallmentCategoryUseCase(
            this.installmentUow,
            this.spaceAccessProvider
        );

    public static readonly makeChangeInstallmentCardUseCase = () =>
        new ChangeInstallmentCardUseCase(
            this.installmentUow,
            this.spaceAccessProvider
        );

    public static readonly makeAdjustInstallmentValuesUseCase = () =>
        new AdjustInstallmentValuesUseCase(
            this.installmentUow,
            this.spaceAccessProvider
        );

    public static readonly makeAdjustInstallmentDeadlinesUseCase = () =>
        new AdjustInstallmentDeadlinesUseCase(
            this.installmentUow,
            this.spaceAccessProvider
        );

    public static readonly makeGetInstallmentFormOptionsUseCase = () =>
        new GetInstallmentFormOptionsUseCase(
            this.categoryQueries,
            this.cardQueries,
            this.spaceAccessProvider
        );
}
