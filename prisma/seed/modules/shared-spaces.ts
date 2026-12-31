import {
  BalanceType,
  ContextMemberRole,
  ContextMemberStatus,
  CycleFrequency,
  EntryType,
  MovementDirection,
} from "../../generated/prisma/enums";
import { createAccrual, createAgreement, createSettlement } from "../factories/agreement.factory";
import { createCategoryTree } from "../factories/category.factory";
import { addMember, createSharedContext } from "../factories/context.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createDependent } from "../factories/dependent.factory";
import { createDirectEntry } from "../factories/entry.factory";
import { createWallet } from "../factories/wallet.factory";
import { ANA_USER, BRUNO, CARLA, DIEGO, EDUARDA, FAMILY } from "../keys";
import { DEFAULT_CATEGORY_TREE } from "../presets/categories.preset";
import { FAMILY_CONTEXT_NAME } from "../presets/scenario-keys";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const sharedSpacesModule: SeedModule = {
  name: "shared-spaces",
  profiles: ["dev", "demo"],
  dependsOn: ["ana-user", "other-users"],
  async run(ctx) {
    const { prisma } = ctx;
    const { timeline } = ctx;
    const { inMonth } = timeline;
    /** Instante num dia do mês atual + `offset` meses. */
    const on = (offset: number, dayOfMonth: number, time: string) =>
      at(inMonth(offset, dayOfMonth), time);
    const anaId = ctx.get(ANA_USER).ownerPartyId;
    const brunoId = ctx.get(BRUNO).space.ownerPartyId;
    const carlaId = ctx.get(CARLA).space.ownerPartyId;
    const diegoId = ctx.get(DIEGO).space.ownerPartyId;
    const eduardaId = ctx.get(EDUARDA).space.ownerPartyId;

    console.log("🤝 Populando contextos compartilhados, membros e obrigações de grupo...");

    // =========================================================================
    // CENÁRIO 1: "Casa Ana & Bruno" (Gestão Familiar + Rateio de Condomínio)
    // =========================================================================
    const familySpace = await createSharedContext(prisma, anaId, FAMILY_CONTEXT_NAME);

    await addMember(prisma, familySpace, {
      partyId: brunoId,
      role: ContextMemberRole.ADMIN,
      status: ContextMemberStatus.ACTIVE,
      invitedByPartyId: anaId,
    });

    const lucasDependent = await createDependent(prisma, anaId, {
      name: "Lucas Souza Lima",
      birthDate: inMonth(-125, 20),
    });
    await addMember(prisma, familySpace, {
      partyId: lucasDependent.id,
      role: ContextMemberRole.DEPENDENT,
      status: ContextMemberStatus.ACTIVE,
      invitedByPartyId: anaId,
    });

    await addMember(prisma, familySpace, {
      partyId: carlaId,
      role: ContextMemberRole.MEMBER,
      status: ContextMemberStatus.PENDING,
      invitedByPartyId: brunoId,
    });

    await addMember(prisma, familySpace, {
      partyId: diegoId,
      role: ContextMemberRole.MEMBER,
      status: ContextMemberStatus.REMOVED,
      invitedByPartyId: anaId,
    });

    const contaConjunta = await createWallet(prisma, familySpace, {
      name: "Conta Conjunta Itaú",
      initialBalance: { amount: 850000, date: on(-1, 1, "10:00") },
    });

    await createWallet(prisma, familySpace, {
      name: "Reserva Reforma da Sala",
      type: BalanceType.RESERVE,
      initialBalance: { amount: 1200000, date: on(-1, 1, "10:05") },
    });

    const familyCategories = await createCategoryTree(prisma, familySpace, DEFAULT_CATEGORY_TREE);

    // Obrigação original a pagar do grupo (PAYABLE ancorado na subcategoria Condomínio)
    // Será rateada entre Ana e Bruno no módulo claims via parentId!
    const condominioAgreement = await createAgreement(prisma, familySpace, {
      name: "Condomínio Edifício Solar",
      categoryId: familyCategories.sub.condominio.id,
      amount: 145000,
      startsAt: inMonth(-9, 1),
      rules: [
        { effectiveFrom: inMonth(-9, 1), frequency: CycleFrequency.MONTHLY, closingDay: 1, dueDay: 10 },
      ],
    });

    await createAccrual(prisma, {
      commitmentBalanceId: condominioAgreement.id,
      categoryBalanceId: familyCategories.sub.condominio.id,
      description: "Taxa Condominial",
      amount: 145000,
      dueDate: on(-1, 10, "08:00"),
      competanceDate: on(-1, 1, "00:00"),
    });

    await createSettlement(prisma, {
      walletBalanceId: contaConjunta.id,
      commitmentBalanceId: condominioAgreement.id,
      description: "Pagamento Condomínio",
      amount: 145000,
      dueDate: on(-1, 10, "11:00"),
      competanceDate: on(-1, 1, "00:00"),
    });

    await createCreditCard(prisma, familySpace, {
      name: "Cartão Família C6 Carbon",
      startsAt: inMonth(-9, 1),
      limit: 2000000,
      closingDay: 10,
      dueDay: 17,
      initialExpenses: [
        {
          description: "Compra do Mês - Atacadão",
          amount: 189000,
          date: on(-1, 5, "18:30"),
          categoryId: familyCategories.sub.supermercado.id,
        },
      ],
    });

    // =========================================================================
    // CENÁRIO 2: "Viagem Bariloche" (Grupo de Amigos)
    // =========================================================================
    const tripSpace = await createSharedContext(prisma, carlaId, "Viagem Bariloche");

    await Promise.all(
      [anaId, brunoId, diegoId].map((friendId) =>
        addMember(prisma, tripSpace, {
          partyId: friendId,
          role: ContextMemberRole.MEMBER,
          status: ContextMemberStatus.ACTIVE,
          invitedByPartyId: carlaId,
        })
      )
    );

    await addMember(prisma, tripSpace, {
      partyId: eduardaId,
      role: ContextMemberRole.MEMBER,
      status: ContextMemberStatus.PENDING,
      invitedByPartyId: carlaId,
    });

    const caixinhaViagem = await createWallet(prisma, tripSpace, {
      name: "Caixinha Coletiva Wise",
      initialBalance: { amount: 600000, date: on(-1, 15, "14:00") },
    });

    const tripCategories = await createCategoryTree(prisma, tripSpace, DEFAULT_CATEGORY_TREE);

    await createDirectEntry(prisma, {
      balanceId: caixinhaViagem.id,
      counterpartBalanceId: tripCategories.sub.viagens.id,
      description: "Sinal Chalé Airbnb (4 diárias)",
      amount: 240000,
      direction: MovementDirection.DEBIT,
      type: EntryType.DIRECT,
      date: on(-1, 18, "16:20"),
    });

    // =========================================================================
    // CENÁRIO 3: "República & Rateio" (Diego ADMIN -> Ana PENDING)
    // =========================================================================
    const repSpace = await createSharedContext(prisma, diegoId, "República & Rateio");

    await addMember(prisma, repSpace, {
      partyId: eduardaId,
      role: ContextMemberRole.ADMIN,
      status: ContextMemberStatus.ACTIVE,
    });

    await addMember(prisma, repSpace, {
      partyId: anaId,
      role: ContextMemberRole.MEMBER,
      status: ContextMemberStatus.PENDING,
      invitedByPartyId: diegoId,
    });

    await createCategoryTree(prisma, repSpace, DEFAULT_CATEGORY_TREE);

    await createWallet(prisma, repSpace, {
      name: "Fundo Luz, Água e Fibra",
      initialBalance: { amount: 42000, date: on(-1, 20, "09:00") },
    });

    ctx.set(FAMILY, {
      space: familySpace,
      wallets: { contaConjunta },
      categories: familyCategories,
      agreements: { condominioAgreement },
    });
  },
};
