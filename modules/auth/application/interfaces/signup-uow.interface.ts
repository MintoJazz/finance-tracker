import { IPartyRepository } from "./party-repository.interface";
import { IAuthRepository } from "./auth-repository.interface";
import type { CreateSpaceWithOwner } from "@/domain/space/models/space.schema";

export interface SignupUnitOfWorkRepositories {
  partyRepo: IPartyRepository;
  authRepo: IAuthRepository;
  contextRepo: { createWithOwner(data: CreateSpaceWithOwner): Promise<{ id: number; name: string }> };
}

export interface ISignupUnitOfWork {
  run<T>(work: (repos: SignupUnitOfWorkRepositories) => Promise<T>): Promise<T>;
}
