import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: [
      "{domain,features,lib/server,types}/**/*.spec.ts",
      "components/header/**/*.spec.ts",
      // Caracterização do legado congelado (fase B de `.agents/backlog/operations/plan.md`).
      "modules/operations/**/*.characterization.spec.ts",
    ],
    // Integração (banco real) roda por `test:integration` (DIR-TEST-003).
    exclude: ["**/*.integration.spec.ts", "domain/**/*.queries.spec.ts"],
  },
});
