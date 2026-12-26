import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["{domain,features,lib/server}/**/*.integration.spec.ts", "domain/**/*.queries.spec.ts", "tests/integration/**/*.integration.spec.ts", "modules/operations/**/*.characterization.integration.spec.ts"],
    // Os specs compartilham o mesmo banco.
    fileParallelism: false,
    passWithNoTests: true,
    setupFiles: ["dotenv/config"],
  },
});
