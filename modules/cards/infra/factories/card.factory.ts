import { cyclePeriodFetcher, cycleQueries } from "@/domain/cycles/infra/instances"
import { makeCardStatementQueries } from "@/domain/movements/infra/instances"
import { GetCardStatementUseCase } from "../../application/use-cases/get-card-statement.use-case"
import { GetCycleDetailUseCase } from "../../application/use-cases/get-cycle-detail.usecase"
import { GetSpaceAccessUseCase } from "@/modules/space/application/use-cases/get-acess.use-case"
import { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface"
import { GetContextCardsUseCase } from "../../application/use-cases/get-context-cards.use-case"
import { CreateCardUseCase } from "../../application/use-cases/create-card.use-case"
import { UpdateCardUseCase } from "../../application/use-cases/update-card.use-case"
import { ArchiveCardUseCase } from "../../application/use-cases/archive-card.use-case"
import { RestoreCardUseCase } from "../../application/use-cases/restore-card.use-case"
import { GetCardByIdUseCase } from "../../application/use-cases/get-card-by-id.use-case"
import { GetCardProfileUseCase } from "../../application/use-cases/get-card-profile.use-case"
import { bindCardRepository, cardRepository, makeCardQueries } from "@/domain/cards/infra/instances"
import { planCardUpdate } from "@/domain/cards/core/card-update"
import { balanceAmountQueries } from "@/domain/movements/infra/instances"
import {
  hasEntriesAfter,
  resolveEffectiveRule,
  sumEffectiveAmount,
} from "@/modules/agreements/application/services/agreement-ledger"
import { toCivilString } from "@/lib/civil-date"
import { prisma } from "@/lib/server/prisma"
import { ICardQueries } from "../../application/interfaces/card-queries.interface"
import { ICardRepository } from "../../application/interfaces/card-repository.interface"
import { IContextMemberRepository } from "@/modules/space/application/interfaces/context-member-repository.interface"
import { PrismaContextMembersRepository } from "@/modules/space/infra/repositories/context-members-prisma.repository"

const ledger = { sumEffectiveAmount, hasEntriesAfter, resolveEffectiveRule }

/** Forma antiga do repositório, até os use cases irem para `features/` (etapa 4). */
const legacyRepository: ICardRepository = {
  create: (data) => cardRepository.create({ ...data, startsOn: toCivilString(new Date()) }),
  findByIdAndContextId: cardRepository.findByIdAndContextId,
  archive: cardRepository.archive,
  restore: cardRepository.restore,
  update: (id, contextId, data) =>
    prisma.$transaction(async (tx) => {
      const cards = bindCardRepository(tx)
      const history = await cards.findAgreementHistory(id, contextId)
      if (!history) throw new Error(`Agreement não encontrado para o cartão id=${id}`)

      const rule = resolveEffectiveRule(history.rules)
      const plan = planCardUpdate(
        {
          limit: sumEffectiveAmount(history.amountEntries),
          closingDay: rule?.closingDay ?? null,
          dueDay: rule?.dueDay ?? null,
          hasScheduledLimit: hasEntriesAfter(history.amountEntries, new Date()),
        },
        data
      )
      const updated = await cards.rename(id, contextId, plan.name)
      if (plan.limitDelta !== 0) await cards.addLimitDelta(id, plan.limitDelta)
      if (plan.rule) await cards.saveRule(id, toCivilString(new Date()), plan.rule)
      return updated
    }),
}

export class CardFactory {
  private static readonly cardQueries: ICardQueries = makeCardQueries(balanceAmountQueries.sumByBalance, ledger)
  private static readonly cardRepository: ICardRepository = legacyRepository
  private static readonly memberRepository: IContextMemberRepository =
    new PrismaContextMembersRepository()

  private static readonly spaceAccessProvider: ISpaceAccessProvider =
    new GetSpaceAccessUseCase(this.memberRepository)

  public static readonly makeGetCardStatementUseCase = () =>
    new GetCardStatementUseCase(
      makeCardStatementQueries(cyclePeriodFetcher),
      this.spaceAccessProvider,
      this.cardQueries
    )
  public static readonly makeGetCycleDetailUseCase = () =>
    new GetCycleDetailUseCase(cycleQueries, this.spaceAccessProvider)
  public static readonly makeGetContextCardsUseCase = () =>
    new GetContextCardsUseCase(this.cardQueries, this.spaceAccessProvider)
  public static readonly makeCreateCardUseCase = () =>
    new CreateCardUseCase(this.cardRepository, this.spaceAccessProvider)
  public static readonly makeUpdateCardUseCase = () =>
    new UpdateCardUseCase(this.cardRepository, this.spaceAccessProvider)
  public static readonly makeArchiveCardUseCase = () =>
    new ArchiveCardUseCase(this.cardRepository, this.spaceAccessProvider)
  public static readonly makeRestoreCardUseCase = () =>
    new RestoreCardUseCase(this.cardRepository, this.spaceAccessProvider)
  public static readonly makeGetCardByIdUseCase = () =>
    new GetCardByIdUseCase(this.cardQueries, this.spaceAccessProvider)
  public static readonly makeGetCardProfileUseCase = () =>
    new GetCardProfileUseCase(this.cardQueries, this.spaceAccessProvider)
}
