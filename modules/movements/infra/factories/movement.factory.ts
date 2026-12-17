import { prisma } from "@/lib/server/prisma";
import { CyclePeriodPrismaFetcher } from "@/modules/cycles/infra/repositories/cycle-period-prisma.fetcher";
import { GetSpaceAccessUseCase } from "@/modules/space/application/use-cases/get-acess.use-case";
import { IContextMemberRepository } from "@/modules/space/application/interfaces/context-member-repository.interface";
import { PrismaContextMembersRepository } from "@/modules/space/infra/repositories/context-members-prisma.repository";
import { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { balanceAmountQueries } from "@/domain/movements/infra/instances";
import { makeWalletQueries } from "@/domain/wallets/infra/instances";
import { CardPrismaQueries } from "@/modules/cards/infra/repositories/card-prisma.queries";
import {
    ICardLookupProvider,
    IWalletLookupProvider,
} from "../../application/interfaces/balance-lookup-provider.interface";
import { IWalletStatementQueries } from "../../application/interfaces/wallet-statement-queries.interface";
import { ICardStatementQueries } from "../../application/interfaces/card-statement-queries.interface";
import { GetWalletStatementUseCase } from "../../application/use-cases/get-wallet-statement.use-case";
import { GetCardStatementUseCase } from "../../application/use-cases/get-card-statement.use-case";
import { MovementStatementFetcher } from "../fetchers/movement-statement.fetcher";
import { WalletStatementPrismaQueries } from "../repositories/wallet-statement-prisma.queries";
import { CardStatementPrismaQueries } from "../repositories/card-statement-prisma.queries";

const walletQueries = makeWalletQueries(balanceAmountQueries.sumByBalance);

export class MovementFactory {
    private static readonly statementFetcher = new MovementStatementFetcher();
    private static readonly periodFetcher = new CyclePeriodPrismaFetcher(prisma);
    private static readonly walletStatementQueries: IWalletStatementQueries =
        new WalletStatementPrismaQueries(this.statementFetcher, this.periodFetcher);
    private static readonly cardStatementQueries: ICardStatementQueries =
        new CardStatementPrismaQueries(this.statementFetcher, this.periodFetcher);
    private static readonly memberRepository: IContextMemberRepository =
        new PrismaContextMembersRepository();
    private static readonly spaceAccessProvider: ISpaceAccessProvider =
        new GetSpaceAccessUseCase(this.memberRepository);
    private static readonly walletLookupProvider: IWalletLookupProvider =
        walletQueries;
    private static readonly cardLookupProvider: ICardLookupProvider =
        new CardPrismaQueries();

    public static readonly makeGetWalletStatementUseCase = () =>
        new GetWalletStatementUseCase(
            this.walletStatementQueries,
            this.spaceAccessProvider,
            this.walletLookupProvider
        );

    public static readonly makeGetCardStatementUseCase = () =>
        new GetCardStatementUseCase(
            this.cardStatementQueries,
            this.spaceAccessProvider,
            this.cardLookupProvider
        );
}
