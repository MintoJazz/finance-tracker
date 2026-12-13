/**
 * Consistência dos vínculos entre níveis de regras em `.agents/rules/`:
 * toda `Implementa: DIR-DOM/UX-xxx` precisa da volta em `Implementada por:` e vice-versa,
 * e todo ID citado nesses campos precisa existir. Não usa catraca: vínculo quebrado falha sempre.
 */
export interface RuleFile {
  name: string;
  content: string;
}

const HEADING = /^#{2,3} \[(DIR-[A-Z]+-\d+)\]/;
const ID = /`(DIR-[A-Z]+-\d+)`/g;
const IS_FACT = /^DIR-(DOM|UX)-/;

export function checkRuleLinks(files: RuleFile[]): string[] {
  const defined = new Set<string>();
  const implementa = new Map<string, string[]>();
  const implementadaPor = new Map<string, string[]>();

  for (const file of files) {
    let current: string | null = null;
    for (const line of file.content.split("\n")) {
      const heading = HEADING.exec(line);
      if (heading) {
        current = heading[1];
        defined.add(current);
        continue;
      }
      if (!current) continue;
      const ids = [...line.matchAll(ID)].map((m) => m[1]);
      if (line.startsWith("- **Implementa:**")) {
        implementa.set(current, ids.filter((id) => IS_FACT.test(id)));
      } else if (line.startsWith("- **Implementada por:**")) {
        implementadaPor.set(current, ids);
      }
    }
  }

  const errors: string[] = [];
  for (const [rule, facts] of implementa) {
    for (const fact of facts) {
      if (!defined.has(fact)) errors.push(`${rule} diz implementar ${fact}, que não existe`);
      else if (!(implementadaPor.get(fact) ?? []).includes(rule))
        errors.push(`${rule} diz implementar ${fact}, mas ${fact} não lista ${rule} em "Implementada por"`);
    }
  }
  for (const [fact, rules] of implementadaPor) {
    for (const rule of rules) {
      if (!defined.has(rule)) errors.push(`${fact} lista ${rule}, que não existe`);
      else if (!(implementa.get(rule) ?? []).includes(fact))
        errors.push(`${fact} lista ${rule}, mas ${rule} não diz "Implementa: ${fact}"`);
    }
  }
  return errors;
}
