/**
 * Confere as situações prometidas em `presets/planner-cases.preset.ts` com as leituras do app: o planner e
 * a lista de parcelamentos. Vale no dia da carga, porque a situação de um ciclo muda com os dias.
 */
import { agreementQueries } from "@/domain/agreements/infra/instances";
import { cycleQueries } from "@/domain/cycles/infra/instances";
import { getInstallmentStatus } from "@/domain/installments/core/installment-status";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { spaceQueries } from "@/domain/space/infra/instances";
import { makeLoadPlannerCycles } from "@/features/agreements-planner/use-cases/load-planner-cycles";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";
import {
  INSTALLMENT_CASE_USER,
  INSTALLMENT_CASES,
  ONE_TIME_CASE_USER,
  ONE_TIME_CASES,
  PLANNER_CASE_USER,
  PLANNER_CASES,
} from "../presets/planner-cases.preset";
import { createTimeline } from "../utils/timeline";

interface ExpectedCycle {
  name: string;
  dueDate: string;
  /** `null`: o ciclo não pode aparecer. */
  status: string | null;
}

const { today, day, inMonth, inYear, cardCycle } = createTimeline();
const { due, closes } = cardCycle();

const loadPlannerCycles = makeLoadPlannerCycles({
  listAgreementAccounts: agreementQueries.listAgreementAccounts,
  listSettlementLinks: agreementQueries.listSettlementLinks,
  findSpaceIdentities: spaceQueries.findSpaceIdentities,
  aggregateCycles: cycleQueries.aggregateCycles,
  listInstallmentParcels: installmentQueries.listInstallmentParcels,
});

const onDay = ({ name, due: offset, status }: { name: string; due: number; status: string | null }) => ({
  name,
  dueDate: day(offset),
  status,
});

const { onCard, open, projected } = PLANNER_CASES;
const PLANNER_EXPECTED: ExpectedCycle[] = [
  ...PLANNER_CASES.recurrences.map(onDay),
  onDay(PLANNER_CASES.uncategorized),
  onDay(PLANNER_CASES.registeredToday),
  onDay(PLANNER_CASES.disabledRecorded),
  onDay(PLANNER_CASES.disabledEmpty),
  onDay(PLANNER_CASES.closed),
  ...Object.values(PLANNER_CASES.withoutAmount).map(onDay),
  { ...open, dueDate: due(0) },
  { ...projected, dueDate: inMonth(1, 10) },
  ...onCard.cycles.flatMap(({ invoice, status, invoiceStatus }) => [
    { name: onCard.name, dueDate: closes(invoice), status },
    { name: onCard.card, dueDate: due(invoice), status: invoiceStatus },
  ]),
];

const { states, yearEnd, newYear, leapDay, ...oneTimeByDay } = ONE_TIME_CASES;
const ONE_TIME_EXPECTED: ExpectedCycle[] = [
  ...states.map(onDay),
  ...Object.values(oneTimeByDay).map(onDay),
  { ...yearEnd, dueDate: inYear(0, 12, 31) },
  { ...newYear, dueDate: inYear(1, 1, 1) },
  { ...leapDay, dueDate: inYear(1, 2, 29) },
];

const failures: string[] = [];
let checked = 0;

function compare(label: string, actual: string | null, expected: string | null) {
  checked += 1;
  if (actual === expected) return;
  failures.push(`${label}: esperado ${expected ?? "não aparecer"}, veio ${actual ?? "nada"}`);
}

async function findContextId(email: string) {
  const auth = await prisma.auth.findUnique({
    where: { email },
    include: { party: { include: { contexts: true } } },
  });
  const contextId = auth?.party.contexts[0]?.contextId;
  if (!auth || !contextId) {
    throw new Error(`Usuário ${email} não encontrado. Rode npm run db:seed:reset.`);
  }
  const seededOn = toCivilString(auth.party.createdAt);
  if (seededOn !== today) {
    throw new Error(`O seed é de ${seededOn} e hoje é ${today}: rode npm run db:seed:reset e confira de novo.`);
  }
  return contextId;
}

async function checkCycles(email: string, expected: ExpectedCycle[]) {
  const contextId = await findContextId(email);
  const period = { from: inYear(-1, 1, 1), to: inYear(1, 12, 31) };
  const cycles = await loadPlannerCycles(contextId, { period }, civilToLocalMidnight(today));

  for (const { name, dueDate, status } of expected) {
    const found = cycles.filter((cycle) => cycle.agreement.target.name === name && cycle.dueDate === dueDate);
    compare(`${name} (${dueDate})`, found.map((cycle) => cycle.status).join("+") || null, status);
  }
}

async function checkInstallments() {
  const contextId = await findContextId(INSTALLMENT_CASE_USER.email);

  for (const { name, status, paid, total } of Object.values(INSTALLMENT_CASES)) {
    const balance = await prisma.balance.findFirst({ where: { contextId, name } });
    const item = balance && (await installmentQueries.findInstallmentById(balance.id, contextId));
    const actual =
      item && `${getInstallmentStatus(item)} ${item.paidInstallments}/${item.totalInstallments}`;
    compare(name, actual, `${status} ${paid}/${total}`);
  }
}

async function runCheck() {
  await checkCycles(PLANNER_CASE_USER.email, PLANNER_EXPECTED);
  await checkCycles(ONE_TIME_CASE_USER.email, ONE_TIME_EXPECTED);
  await checkInstallments();

  if (failures.length > 0) {
    console.error(`❌ ${failures.length} de ${checked} casos de borda fora do esperado:`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log(`✅ ${checked} casos de borda na situação esperada em ${today}.`);
}

runCheck()
  .catch((e) => {
    console.error("❌", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
