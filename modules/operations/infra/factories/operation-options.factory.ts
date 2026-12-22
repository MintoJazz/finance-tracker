import { contextMemberQueries } from "@/domain/space/infra/instances"
import { failure, success } from "@/types/result.types"
import type { ISpaceAccessProvider } from "../../application/interfaces/space-access-provider.interface"
import type {
  ICategoryOptionsProvider,
  ICustodyOptionsProvider,
  ISubcategoryOptionsProvider,
} from "../../application/interfaces/operation-options-provider.interface"
import { cycleQueries } from "@/domain/cycles/infra/instances"
import { categoryQueries } from "@/domain/categories/infra/instances"
import { GetCardInvoiceOptionsUseCase } from "../../application/use-cases/get-card-invoice-options.usecase"
import { balanceAmountQueries } from "@/domain/movements/infra/instances"
import { makeWalletQueries } from "@/domain/wallets/infra/instances"
import { makeCardQueries } from "@/domain/cards/infra/instances"
import { CustodyOptionsService } from "../../application/services/custody-options.service"
import { CategoryOptionsPrismaProvider } from "../providers/category-options-prisma.provider"
import { PrismaOperationPlanExecutor } from "../executors/operation-plan-prisma.executor"
import type { IOperationPlanExecutor } from "../../application/interfaces/operation-plan-executor.interface"
import { GetOperationOptionsUseCase } from "../../application/use-cases/get-operation-options.use-case"
import { GetCustodyOptionsUseCase } from "../../application/use-cases/get-custody-options.use-case"
import { ExecuteOperationUseCase } from "../../application/use-cases/execute-operation.use-case"

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance)

export class OperationOptionsFactory {
  private static readonly spaceAccessProvider: ISpaceAccessProvider = {
    execute: async ({ contextId, partyId }) => {
      try {
        const access = await contextMemberQueries.findSpaceAccess(contextId, partyId)
        if (!access) {
          console.warn(`[SpaceAccess] Acesso negado: sem vínculo ativo para contextId=${contextId} e partyId=${partyId}`)
          return failure("Sem permissão para acessar este contexto!")
        }
        return success(access)
      } catch (error) {
        console.error("[SpaceAccess] Falha crítica:", error)
        return failure("Ocorreu um erro interno. Tente novamente mais tarde.")
      }
    },
  }

  private static readonly custodyOptionsProvider =
    new CustodyOptionsService(walletQueries, makeCardQueries(balanceAmountQueries.sumByBalance))
  private static readonly categoryOptionsProvider =
    new CategoryOptionsPrismaProvider(categoryQueries)
  private static readonly planExecutor: IOperationPlanExecutor =
    new PrismaOperationPlanExecutor()

  public static makeCustodyOptionsProvider(): ICustodyOptionsProvider {
    return this.custodyOptionsProvider
  }

  public static makeCategoryOptionsProvider(): ICategoryOptionsProvider {
    return this.categoryOptionsProvider
  }

  public static makeSubcategoryOptionsProvider(): ISubcategoryOptionsProvider {
    return this.categoryOptionsProvider
  }

  public static makeOperationPlanExecutor(): IOperationPlanExecutor {
    return this.planExecutor
  }

  public static readonly makeGetCardInvoiceOptionsUseCase = () =>
    new GetCardInvoiceOptionsUseCase(cycleQueries, this.spaceAccessProvider)

  public static readonly makeGetCustodyOptionsUseCase = () =>
    new GetCustodyOptionsUseCase(
      this.spaceAccessProvider,
      this.makeCustodyOptionsProvider()
    )

  public static readonly makeGetOperationOptionsUseCase = () =>
    new GetOperationOptionsUseCase(
      this.spaceAccessProvider,
      this.makeCustodyOptionsProvider(),
      this.makeCategoryOptionsProvider(),
      this.makeSubcategoryOptionsProvider()
    )

  public static readonly makeExecuteOperationUseCase = () =>
    new ExecuteOperationUseCase(
      this.spaceAccessProvider,
      this.makeOperationPlanExecutor()
    )
}


