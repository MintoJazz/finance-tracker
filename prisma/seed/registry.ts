import { agreementEdgeCasesModule } from "./modules/agreement-edge-cases";
import { agreementFixturesModule } from "./modules/agreement-fixtures";
import { anaAgreementsModule } from "./modules/ana-agreements";
import { anaCategoriesModule } from "./modules/ana-categories";
import { anaCreditCardsModule } from "./modules/ana-credit-cards";
import { anaInstallmentsModule } from "./modules/ana-installments";
import { anaInvoicesModule } from "./modules/ana-invoices";
import { anaOneTimeModule } from "./modules/ana-one-time";
import { anaTransactionsModule } from "./modules/ana-transactions";
import { anaUserModule } from "./modules/ana-user";
import { anaWalletsModule } from "./modules/ana-wallets";
import { archiveBalancesModule } from "./modules/archive-balances";
import { authFixturesModule } from "./modules/auth-fixtures";
import { cardEdgeCasesModule } from "./modules/card-edge-cases";
import { cardFixturesModule } from "./modules/card-fixtures";
import { categoryFixturesModule } from "./modules/category-fixtures";
import { claimsModule } from "./modules/claims";
import { cycleFixturesModule } from "./modules/cycle-fixtures";
import { friendshipsModule } from "./modules/friendships";
import { installmentEdgeCasesModule } from "./modules/installment-edge-cases";
import { installmentFixturesModule } from "./modules/installment-fixtures";
import { oneTimeEdgeCasesModule } from "./modules/one-time-edge-cases";
import { otherUsersModule } from "./modules/other-users";
import { plannerEdgeCasesModule } from "./modules/planner-edge-cases";
import { recurrenceFixturesModule } from "./modules/recurrence-fixtures";
import { sharedSpacesModule } from "./modules/shared-spaces";
import { spaceFixturesModule } from "./modules/space-fixtures";
import { statementEdgeCasesModule } from "./modules/statement-edge-cases";
import { statementFixturesModule } from "./modules/statement-fixtures";
import { storageFixturesModule } from "./modules/storage-fixtures";
import { walletEdgeCasesModule } from "./modules/wallet-edge-cases";
import { walletFixturesModule } from "./modules/wallet-fixtures";
import type { SeedModule, SeedProfile } from "./types";

/**
 * A ordem da lista é a ordem de escrita: a ordenação topológica só muda a posição
 * de um módulo quando uma dependência dele está listada depois.
 */
export const SEED_MODULES: readonly SeedModule[] = [
  anaUserModule,
  anaWalletsModule,
  anaCategoriesModule,
  anaAgreementsModule,
  anaTransactionsModule,
  anaCreditCardsModule,
  anaInstallmentsModule,
  anaInvoicesModule,
  anaOneTimeModule,
  otherUsersModule,
  friendshipsModule,
  sharedSpacesModule,
  claimsModule,
  walletFixturesModule,
  cycleFixturesModule,
  walletEdgeCasesModule,
  statementFixturesModule,
  statementEdgeCasesModule,
  cardFixturesModule,
  cardEdgeCasesModule,
  agreementFixturesModule,
  agreementEdgeCasesModule,
  plannerEdgeCasesModule,
  oneTimeEdgeCasesModule,
  installmentEdgeCasesModule,
  categoryFixturesModule,
  recurrenceFixturesModule,
  installmentFixturesModule,
  spaceFixturesModule,
  authFixturesModule,
  storageFixturesModule,
  archiveBalancesModule,
];

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function indexByName(modules: readonly SeedModule[]): Map<string, SeedModule> {
  const byName = new Map<string, SeedModule>();
  for (const seedModule of modules) {
    if (!KEBAB_CASE.test(seedModule.name)) {
      throw new Error(`Módulo de seed "${seedModule.name}": o nome deve ser kebab-case.`);
    }
    if (byName.has(seedModule.name)) {
      throw new Error(`Módulo de seed "${seedModule.name}" registrado mais de uma vez.`);
    }
    byName.set(seedModule.name, seedModule);
  }
  for (const seedModule of modules) {
    for (const dependency of seedModule.dependsOn ?? []) {
      if (!byName.has(dependency)) {
        throw new Error(
          `Módulo de seed "${seedModule.name}" depende de "${dependency}", que não existe.`
        );
      }
    }
  }
  return byName;
}

/**
 * Módulos a executar, com as dependências antes de quem depende delas.
 * `only` substitui o filtro por perfil; dependências entram mesmo fora do perfil.
 */
export function resolveModules(
  options: { profile: SeedProfile; only?: string[] },
  modules: readonly SeedModule[] = SEED_MODULES
): SeedModule[] {
  const byName = indexByName(modules);

  const unknown = (options.only ?? []).filter((name) => !byName.has(name));
  if (unknown.length > 0) {
    throw new Error(
      `Módulo(s) de seed inexistente(s): ${unknown.join(", ")}. Disponíveis: ${[...byName.keys()].join(", ")}.`
    );
  }

  const selected = modules.filter((seedModule) =>
    options.only
      ? options.only.includes(seedModule.name)
      : seedModule.profiles.includes(options.profile)
  );

  const ordered = new Set<SeedModule>();
  const path: string[] = [];

  const visit = (seedModule: SeedModule) => {
    if (ordered.has(seedModule)) return;
    if (path.includes(seedModule.name)) {
      throw new Error(
        `Ciclo de dependência no seed: ${[...path, seedModule.name].join(" -> ")}.`
      );
    }
    path.push(seedModule.name);
    for (const dependency of seedModule.dependsOn ?? []) visit(byName.get(dependency)!);
    path.pop();
    ordered.add(seedModule);
  };

  selected.forEach(visit);
  return [...ordered];
}
