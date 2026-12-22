import { prisma } from "@/lib/server/prisma";
import { PrismaClient } from "@/prisma/generated/prisma/client";
import {
  ISignupUnitOfWork,
  SignupUnitOfWorkRepositories,
} from "@/modules/auth/application/interfaces/signup-uow.interface";
import { bindAuthRepository, bindPartyRepository, authQueries, partyQueries } from "@/domain/auth/infra/instances";
import { bindSpaceRepository } from "@/domain/space/infra/instances";

export class PrismaSignupUnitOfWork implements ISignupUnitOfWork {
  constructor(private readonly prismaClient: PrismaClient = prisma) { }

  async run<T>(work: (repos: SignupUnitOfWorkRepositories) => Promise<T>): Promise<T> {
    return this.prismaClient.$transaction(async (tx) => {
      const partyRepo = { ...partyQueries, ...bindPartyRepository(tx) };
      const authRepo = { ...authQueries, ...bindAuthRepository(tx) };
      const contextRepo = bindSpaceRepository(tx);

      return work({ partyRepo, authRepo, contextRepo });
    });
  }
}
