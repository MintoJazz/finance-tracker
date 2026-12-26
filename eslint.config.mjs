import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // DIR-FE-021 / DIR-ARQ-013: a UI recebe a projeção pronta do backend. Registros contábeis
    // (Prisma) e fetchers de leitura são internos da infra e não entram no bundle da UI.
    files: ["domain/*/ui/**", "features/*/{view,blocks,components,hooks,commands}/**", "app/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/infra/registries/*", "**/infra/fetchers/*"],
              message:
                "UI não importa registros nem fetchers da infra: consuma o contrato projetado (ex.: MovementListItem, typeOptions) via action ou fachada.",
            },
          ],
        },
      ],
    },
  },
  {
    // Catraca: estas regras vêm como aviso no preset do Next, e aviso não entra em eslint-suppressions.json.
    // Como erro, o estoque fica registrado lá e qualquer ocorrência nova quebra o lint.
    rules: {
      "@typescript-eslint/no-unused-vars": "error",
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/incompatible-library": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
