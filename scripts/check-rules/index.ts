/**
 * Roda as checagens estáticas de `checks.ts` e aplica a catraca com `allowlist.json`.
 *
 *   npm run check:rules              # falha com violação nova ou item obsoleto na allowlist
 *   npm run check:rules -- --update  # regrava a allowlist com as violações atuais (só para legado)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  buildAllowlist,
  evaluateRatchet,
  formatReport,
  isClean,
  type Allowlist,
  type Finding,
} from "../lib/ratchet";
import { listFiles, matchesGlob } from "../lib/glob";
import { CODE_CHECKS, checkKey, type SourceFile } from "./checks";
import { checkRuleLinks, type RuleFile } from "./rule-links";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const ALLOWLIST_PATH = fileURLToPath(new URL("./allowlist.json", import.meta.url));
const ALLOWLIST_LABEL = "scripts/check-rules/allowlist.json";

const SOURCE_ROOTS = ["app", "components", "domain", "features", "hooks", "lib", "modules", "types"];
const RULES_DIR = ".agents/rules";

function readAllowlist(): Allowlist {
  try {
    return JSON.parse(readFileSync(ALLOWLIST_PATH, "utf8")) as Allowlist;
  } catch {
    return {};
  }
}

function readRuleFiles(): RuleFile[] {
  const dir = path.join(ROOT, RULES_DIR);
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".md"))
    .map((name) => ({ name, content: readFileSync(path.join(dir, name), "utf8") }));
}

export function runChecks(): Finding[] {
  const allFiles = SOURCE_ROOTS.filter((dir) => existsSync(path.join(ROOT, dir)))
    .flatMap((dir) => listFiles(ROOT, dir))
    .sort();
  const fileSet = new Set(allFiles);
  const ctx = { exists: (p: string) => fileSet.has(p) };
  const cache = new Map<string, string>();
  const read = (p: string): string => {
    let content = cache.get(p);
    if (content === undefined) {
      content = readFileSync(path.join(ROOT, p), "utf8");
      cache.set(p, content);
    }
    return content;
  };

  const findings: Finding[] = [];
  for (const check of CODE_CHECKS) {
    const files = allFiles.filter(
      (p) =>
        check.include.some((g) => matchesGlob(p, g)) &&
        !(check.exclude ?? []).some((g) => matchesGlob(p, g)),
    );
    for (const p of files) {
      const file: SourceFile = { path: p, content: read(p) };
      if (check.violates(file, ctx)) findings.push({ check: checkKey(check), ref: p });
    }
  }
  return findings;
}

function main(): number {
  const update = process.argv.includes("--update");
  const allowlist = readAllowlist();
  const checks = CODE_CHECKS.map(checkKey);
  const findings = runChecks();

  if (update) {
    const next = buildAllowlist(checks, findings, allowlist, "legado conhecido");
    writeFileSync(ALLOWLIST_PATH, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Allowlist regravada em ${ALLOWLIST_LABEL} (${findings.length} ocorrência(s)).`);
    return 0;
  }

  const report = evaluateRatchet(checks, findings, allowlist);
  console.log(formatReport(report, ALLOWLIST_LABEL));

  const linkErrors = checkRuleLinks(readRuleFiles());
  if (linkErrors.length > 0) {
    console.log(`\nVínculos quebrados entre regras (${RULES_DIR}):`);
    for (const error of linkErrors) console.log(`  - ${error}`);
  } else {
    console.log(`\nVínculos entre regras (${RULES_DIR}): ok`);
  }

  return isClean(report) && linkErrors.length === 0 ? 0 : 1;
}

process.exitCode = main();
