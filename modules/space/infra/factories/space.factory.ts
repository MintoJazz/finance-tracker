import { IContextMemberRepository } from "@/modules/space/application/interfaces/context-member-repository.interface";
import { PrismaContextMembersRepository } from "../repositories/context-members-prisma.repository";
import { spaceQueries } from "@/domain/space/infra/instances";
import { GetSpaceAccessUseCase } from "@/modules/space/application/use-cases/get-acess.use-case";
import { GetUserContextsUseCase } from "@/modules/space/application/use-cases/get-user-contexts.use-case";
import { SwitchContextUseCase } from "@/modules/space/application/use-cases/switch-context.use-case";

export class SpaceFactory {
    private static readonly contextMemberRepository: IContextMemberRepository = new PrismaContextMembersRepository();

    public static readonly makeGetAccess = () => new GetSpaceAccessUseCase(this.contextMemberRepository);
    public static readonly makeGetUserContexts = () => new GetUserContextsUseCase(spaceQueries);
    public static readonly makeSwitchContext = () => new SwitchContextUseCase(this.contextMemberRepository);
}