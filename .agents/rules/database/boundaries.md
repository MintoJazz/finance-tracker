# Banco de Dados: fronteiras e acesso

Nível: **como gravar e apurar**. Fatos de negócio em `business/domain.md`.

Isolamento por espaço financeiro e limites do que o banco decide. Escopo de tenant em SQL cru: `DIR-ARQ-011` (`backend/infra.md`).

## [DIR-DB-003] Isolamento multi-tenant via `FinancialContext`

- **Escopo:** `FinancialContext`, `Balance`, `ContextMember`
- **Invariante:** Todo `Balance` pertence a exatamente um `FinancialContext`, que delimita a fronteira do livro-razão.
- **Gatilho (WHEN):** Ao criar ou associar contas (`Balance`) e membros (`ContextMember`).
- **Ação obrigatória (THEN):** Vincular toda conta e participação de membro a um `FinancialContext` explícito.
- **Exceção:** `Entries` de cobrança entre espaços (`CLAIM_OPENING`, `CLAIM_PAYMENT`, `CLAIM_RECEIPT`) podem ter `Movements` em contas de contextos diferentes (credor e devedor), conforme `DIR-DB-043` e `DIR-DB-044`. A regra de baixa de uma cobrança liga a conta a pagar do devedor à conta a receber do credor, em outro contexto (`DIR-DB-050`). Cada `Balance` continua pertencendo a um único contexto.
- **Antipadrão (NEVER):** Criar `Balance` sem `contextId` ou misturar livros-razão fora da fronteira de `FinancialContext`.
- **Verificação:** check:db + check:rules + teste — `DIR-DB-003/entry-single-context`; SQL cru coberto por `DIR-ARQ-011`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 1
- **Implementa:** `DIR-DOM-002`

---

## Fora do escopo do banco

Itens que tinham regra de outro nível foram promovidos: apresentação de sinais → `DIR-UX-010`; ocultação de contas removidas → `DIR-UX-008`; autorização por contexto e papel → `DIR-DOM-006`; privacidade do bloqueio → `DIR-DOM-034`. Restam decisões futuras de aplicação:

- **Restrições por e-mail não verificado (`Auth.emailVerifiedAt`)** (_Pergunta 19_): não bloquear uso básico no MVP (ou restringir apenas convites/compartilhamento) enquanto `emailVerifiedAt IS NULL`.
- **Orquestração de upload em duas etapas e limpeza periódica de `Attachment`** (_Pergunta 25_): geração de URL pré-assinada, callback de confirmação e job de expiração de registros `PENDING` antigos usando o índice `(status, createdAt)`.
- **Deduplicação/vínculo automático via `Party.documentNumber`** (_Pergunta 18_): fluxo futuro de aplicação para a etapa de social e gerência de dependentes.
