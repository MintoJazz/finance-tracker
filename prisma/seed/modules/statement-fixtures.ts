/** Fixtures dos specs de integração dos extratos (DIR-TEST-003). */
import { BalanceType, EntryType, MovementDirection, SettlementMode } from "../../generated/prisma/enums";
import { createAgreement, createSettlement } from "../factories/agreement.factory";
import { createCategory } from "../factories/category.factory";
import {
  acceptClaim,
  createClaimAccounts,
  openRootClaim,
  payClaim,
  receiveClaim,
} from "../factories/claim.factory";
import { createCreditCard } from "../factories/credit-card.factory";
import { createDirectEntry, createSplitEntry, createTransfer, reverseEntry } from "../factories/entry.factory";
import { createUser } from "../factories/user.factory";
import { createWallets } from "../factories/wallet.factory";
import { STATEMENT_FIXTURE_USERS as USERS, STATEMENT_FIXTURES as F } from "../presets/statement-fixtures.preset";
import type { SeedModule } from "../types";

export const statementFixturesModule: SeedModule = {
  name: "statement-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const root = await createCategory(prisma, space, { name: F.category.root });
    const leaf = (name: string, isArchived = false) =>
      createCategory(prisma, space, { name, parentId: root.id, isArchived });
    const first = await leaf(F.category.first);
    const second = await leaf(F.category.second);
    const archived = await leaf(F.category.archived, true);
    const [wallet, otherWallet] = await createWallets(prisma, space, [
      { name: F.wallet },
      { name: F.otherWallet },
    ]);
    const card = await createCreditCard(prisma, space, {
      name: F.card,
      limit: 500000,
      closingDay: 20,
      dueDay: 28,
      startsAt: "2026-01-01",
    });
    const installment = await createAgreement(prisma, space, {
      name: F.installment,
      balanceType: BalanceType.INSTALLMENT,
      categoryId: first.id,
      amount: F.entries.cession.amount,
      startsAt: "2026-03-01",
      rules: [{ effectiveFrom: "2026-03-01", dueDay: 10 }],
    });

    const e = F.entries;
    await createDirectEntry(prisma, {
      ...e.adjustment,
      balanceId: wallet.id,
      direction: MovementDirection.CREDIT,
      type: EntryType.ADJUSTMENT,
    });
    await createDirectEntry(prisma, {
      ...e.income,
      balanceId: wallet.id,
      counterpartBalanceId: first.id,
      direction: MovementDirection.CREDIT,
    });
    await createSplitEntry(prisma, {
      balanceId: wallet.id,
      splits: [
        { categoryId: first.id, amount: e.split.first },
        { categoryId: second.id, amount: e.split.second },
      ],
      description: e.split.description,
      direction: MovementDirection.DEBIT,
      date: e.split.date,
    });
    await createTransfer(prisma, { ...e.transfer, fromBalanceId: wallet.id, toBalanceId: otherWallet.id });
    await createDirectEntry(prisma, {
      ...e.purchase,
      balanceId: card.id,
      counterpartBalanceId: first.id,
      direction: MovementDirection.DEBIT,
    });
    await createSettlement(prisma, {
      walletBalanceId: wallet.id,
      commitmentBalanceId: card.id,
      description: e.invoice.description,
      amount: e.invoice.amount,
      dueDate: e.invoice.date,
    });
    await createTransfer(prisma, { ...e.cession, fromBalanceId: card.id, toBalanceId: installment.id });
    // Todo parcelamento em fatura declara o cartão na regra de baixa (DIR-DB-050)
    await prisma.settlementRule.create({
      data: {
        agreementId: installment.id,
        destinationBalanceId: card.id,
        mode: SettlementMode.AUTO,
        effectiveFrom: new Date("2026-03-01T00:00:00Z"),
      },
    });

    const transfer = await createTransfer(prisma, {
      ...e.reversed,
      fromBalanceId: otherWallet.id,
      toBalanceId: wallet.id,
    });
    await reverseEntry(prisma, {
      originalEntryId: transfer.id,
      balanceId: wallet.id,
      counterpartBalanceId: otherWallet.id,
      amount: e.reversed.amount,
      originalDirection: MovementDirection.CREDIT,
      ...e.reversal,
    });
    await createDirectEntry(prisma, {
      ...e.archived,
      balanceId: wallet.id,
      counterpartBalanceId: archived.id,
      direction: MovementDirection.DEBIT,
    });

    // Cobrança entre espaços: o recebimento tem pernas só do credor, a cobrança tem nos dois.
    const debtor = await createUser(prisma, ctx.passwordHash, USERS.debtor);
    const debtorRoot = await createCategory(prisma, debtor, { name: F.category.root });
    const debtorCategory = await createCategory(prisma, debtor, {
      name: F.category.first,
      parentId: debtorRoot.id,
    });
    const [debtorWallet] = await createWallets(prisma, debtor, [{ name: F.wallet }]);
    const claim = await createClaimAccounts(prisma, {
      creditorContextId: space.contextId,
      debtorContextId: debtor.contextId,
      name: "Extrato cobrança",
    });
    const amount = e.claimOpening.amount;
    await openRootClaim(prisma, {
      ...e.claimOpening,
      payableId: claim.payable.id,
      receivableId: claim.receivable.id,
      anchorCategoryId: first.id,
    });
    await acceptClaim(prisma, { payableId: claim.payable.id, categoryDId: debtorCategory.id });
    await payClaim(prisma, {
      ...e.claimPayment,
      walletDId: debtorWallet.id,
      payableId: claim.payable.id,
      amount,
    });
    await receiveClaim(prisma, {
      ...e.claimReceipt,
      receivableId: claim.receivable.id,
      walletCId: wallet.id,
      amount,
      reliefCategory: { categoryId: first.id, amount },
      onusCategory: { categoryId: second.id, amount },
    });
  },
};
