import { prisma } from "@/lib/server/prisma";
import { PrismaClient } from "@/prisma/generated/prisma/client";
import {
  ISignupUnitOfWork,
  SignupUnitOfWorkRepositories,
} from "@/modules/auth/application/interfaces/signup-uow.interface";
import { PrismaPartyRepository } from "../repositories/party-prisma.repository";
import { PrismaAuthRepository } from "../repositories/auth-prisma.repository";
import { bindSpaceRepository } from "@/domain/space/infra/instances";

export class PrismaSignupUnitOfWork implements ISignupUnitOfWork {
  constructor(private readonly prismaClient: PrismaClient = prisma) { }

  async run<T>(work: (repos: SignupUnitOfWorkRepositories) => Promise<T>): Promise<T> {
    return this.prismaClient.$transaction(async (tx) => {
      const partyRepo = new PrismaPartyRepository(tx);
      const authRepo = new PrismaAuthRepository(tx);
      const contextRepo = bindSpaceRepository(tx);

      return work({ partyRepo, authRepo, contextRepo });
    });
  }
}
