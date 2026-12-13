/**
 * Roda as invariantes de `ledger-invariants.ts` contra o banco de `DATABASE_URL` e aplica a catraca.
 *
 *   npm run check:db              # falha com violação nova ou item obsoleto na allowlist
 *   npm run check:db -- --update  # regrava a allowlist com as violações atuais (só para legado)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { prisma } from "@/lib/server/prisma";
import {
  buildAllowlist,
  evaluateRatchet,
  formatReport,
  isClean,
  isSkipped,
  type Allowlist,
  type Finding,
} from "@/scripts/lib/ratchet";
import { LEDGER_INVARIANTS } from "./ledger-invariants";

const ALLOWLIST_PATH = fileURLToPath(new URL("./allowlist.json", import.meta.url));
const ALLOWLIST_LABEL = "prisma/invariants/allowlist.json";

function readAllowlist(): Allowlist {
  try {
    return JSON.parse(readFileSync(ALLOWLIST_PATH, "utf8")) as Allowlist;
  } catch {
    return {};
  }
}

async function main(): Promise<number> {
  const update = process.argv.includes("--update");
  const allowlist = readAllowlist();
  const checks = LEDGER_INVARIANTS.map((inv) => `${inv.rule}/${inv.id}`);
  const findings: Finding[] = [];
  let failedQueries = 0;

  for (const inv of LEDGER_INVARIANTS) {
    const check = `${inv.rule}/${inv.id}`;
    if (isSkipped(allowlist, check)) continue;
    try {
      const rows = await prisma.$queryRawUnsafe<{ ref: string }[]>(inv.sql);
      for (const row of rows) findings.push({ check, ref: row.ref });
    } catch (error) {
      failedQueries++;
      console.error(`✖ ${check}: consulta falhou — ${(error as Error).message.split("\n").pop()}`);
    }
  }

  if (update) {
    const next = buildAllowlist(checks, findings, allowlist, "legado conhecido");
    writeFileSync(ALLOWLIST_PATH, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Allowlist regravada em ${ALLOWLIST_LABEL} (${findings.length} ocorrência(s)).`);
    return failedQueries > 0 ? 1 : 0;
  }

  const report = evaluateRatchet(checks, findings, allowlist);
  console.log(formatReport(report, ALLOWLIST_LABEL));
  return isClean(report) && failedQueries === 0 ? 0 : 1;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .finally(() => prisma.$disconnect());
