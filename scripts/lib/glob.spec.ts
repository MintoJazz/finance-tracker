import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchesGlob } from "./glob";

describe("matchesGlob", () => {
  it("`*` fica dentro de um segmento", () => {
    assert.equal(matchesGlob("hooks/use-x.ts", "hooks/*.ts"), true);
    assert.equal(matchesGlob("hooks/a/use-x.ts", "hooks/*.ts"), false);
  });

  it("`**/` casa zero ou mais diretórios", () => {
    assert.equal(matchesGlob("modules/a/ui/x.ts", "modules/*/ui/**/*.ts"), true);
    assert.equal(matchesGlob("modules/a/ui/b/c/x.ts", "modules/*/ui/**/*.ts"), true);
    assert.equal(matchesGlob("modules/a/infra/x.ts", "modules/*/ui/**/*.ts"), false);
  });

  it("`**` no fim casa qualquer resto", () => {
    assert.equal(matchesGlob("components/archived/a/b.tsx", "components/archived/**"), true);
  });

  it("expande chaves, inclusive aninhadas no meio do padrão", () => {
    assert.equal(matchesGlob("app/x/page.tsx", "app/**/{page,layout}.tsx"), true);
    assert.equal(matchesGlob("lib/a.ts", "{app,lib}/**/*.{ts,tsx}"), true);
    assert.equal(matchesGlob("lib/a.js", "{app,lib}/**/*.{ts,tsx}"), false);
  });

  it("trata parênteses e colchetes das rotas do Next.js como literais", () => {
    const route = "app/(private)/cards/[id]/@modal/(.)edit/page.tsx";
    assert.equal(matchesGlob(route, "app/(private)/*/*/@modal/**/*.tsx"), true);
    assert.equal(matchesGlob("app/private/cards/x/@modal/page.tsx", "app/(private)/*/*/@modal/**/*.tsx"), false);
  });
});
