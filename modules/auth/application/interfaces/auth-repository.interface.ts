import type { Credential, CreateCredential } from "@/domain/auth/models/credential.schema";

export type CreateAuthDTO = CreateCredential;

export interface IAuthRepository {
  findByEmail(email: string): Promise<Credential | null>;
  create(data: CreateAuthDTO): Promise<{ partyId: number; email: string }>;
  updateLastLoginAt(partyId: number, date: Date): Promise<void>;
}
