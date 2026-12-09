/**
 * Catraca de mão única para regras com legado: o legado conhecido fica numa allowlist,
 * ocorrência nova falha e item da allowlist que não ocorre mais também falha (obrigando a
 * tirá-lo da lista). Assim a allowlist só encolhe.
 */

export interface Finding {
  /** Identificador da checagem, no formato `<regra>/<slug>` (ex.: `DIR-FE-008/action-no-session`). */
  check: string;
  /** O que viola: caminho de arquivo, ou chave natural do registro. */
  ref: string;
}

export type AllowlistEntry =
  | { reason: string; refs: string[] }
  | { reason: string; skip: true };

export type Allowlist = Record<string, AllowlistEntry>;

export interface RatchetReport {
  /** Ocorrências fora da allowlist. */
  newFindings: Finding[];
  /** Itens da allowlist que não ocorrem mais. */
  staleRefs: Finding[];
  /** Chaves da allowlist que não correspondem a nenhuma checagem. */
  unknownChecks: string[];
  /** Checagens puladas por `skip`, com o motivo. */
  skipped: { check: string; reason: string }[];
}

export function isSkipped(allowlist: Allowlist, check: string): boolean {
  const entry = allowlist[check];
  return entry !== undefined && "skip" in entry;
}

export function evaluateRatchet(
  checks: readonly string[],
  findings: readonly Finding[],
  allowlist: Allowlist,
): RatchetReport {
  const known = new Set(checks);
  const report: RatchetReport = { newFindings: [], staleRefs: [], unknownChecks: [], skipped: [] };

  for (const key of Object.keys(allowlist).sort()) {
    if (!known.has(key)) report.unknownChecks.push(key);
  }

  for (const check of checks) {
    const entry = allowlist[check];
    if (entry && "skip" in entry) {
      report.skipped.push({ check, reason: entry.reason });
      continue;
    }

    const allowed = new Set(entry?.refs ?? []);
    const found = new Set(findings.filter((f) => f.check === check).map((f) => f.ref));

    for (const ref of [...found].sort()) {
      if (!allowed.has(ref)) report.newFindings.push({ check, ref });
    }
    for (const ref of [...allowed].sort()) {
      if (!found.has(ref)) report.staleRefs.push({ check, ref });
    }
  }

  return report;
}

export function isClean(report: RatchetReport): boolean {
  return (
    report.newFindings.length === 0 &&
    report.staleRefs.length === 0 &&
    report.unknownChecks.length === 0
  );
}

/** Texto do relatório para o terminal. `allowlistPath` aparece nas instruções de correção. */
export function formatReport(report: RatchetReport, allowlistPath: string): string {
  const lines: string[] = [];

  if (report.newFindings.length > 0) {
    lines.push(`✖ ${report.newFindings.length} violação(ões) nova(s):`);
    for (const f of report.newFindings) lines.push(`  ${f.check}  ${f.ref}`);
    lines.push("  Corrija o código. Só inclua na allowlist legado que já existia.", "");
  }

  if (report.staleRefs.length > 0) {
    lines.push(`✖ ${report.staleRefs.length} item(ns) da allowlist não ocorre(m) mais:`);
    for (const f of report.staleRefs) lines.push(`  ${f.check}  ${f.ref}`);
    lines.push(`  Remova-os de ${allowlistPath} (e do inventário em .agents/backlog/).`, "");
  }

  if (report.unknownChecks.length > 0) {
    lines.push(`✖ Chaves da allowlist sem checagem correspondente: ${report.unknownChecks.join(", ")}`, "");
  }

  for (const s of report.skipped) lines.push(`⚠ pulada: ${s.check} — ${s.reason}`);

  if (isClean(report)) lines.push("✔ Nenhuma violação nova; allowlist em dia.");

  return lines.join("\n");
}

/** Gera uma allowlist a partir das ocorrências atuais, preservando motivos e `skip` existentes. */
export function buildAllowlist(
  checks: readonly string[],
  findings: readonly Finding[],
  previous: Allowlist,
  defaultReason: string,
): Allowlist {
  const result: Allowlist = {};
  for (const check of checks) {
    const prev = previous[check];
    if (prev && "skip" in prev) {
      result[check] = prev;
      continue;
    }
    const refs = [...new Set(findings.filter((f) => f.check === check).map((f) => f.ref))].sort();
    if (refs.length > 0) {
      result[check] = { reason: prev?.reason ?? defaultReason, refs };
    }
  }
  return result;
}
