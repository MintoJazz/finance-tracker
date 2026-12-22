import type { CreateParty, PartyRef } from "@/domain/auth/models/party.schema";
import type { Profile } from "@/domain/auth/models/profile.schema";

export type CreatePartyDTO = CreateParty;

export interface IPartyRepository {
  findProfileById(id: number): Promise<Profile | null>;
  findByDocumentNumber(documentNumber: string): Promise<{ id: number } | null>;
  create(data: CreatePartyDTO): Promise<PartyRef>;
  updateAvatar(partyId: number, avatarUrl: string): Promise<void>;
}
