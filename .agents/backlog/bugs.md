# Bugs e Vulnerabilidades de Segurança

> **Prioridade:** tratar antes de qualquer refatoração.

### [BUG-001] Server Action sem checagem de sessão (`translate-icon-search.action.ts`)

- **Arquivo:** `modules/categories/ui/actions/translate-icon-search.action.ts`
- **Regra violada:** `DIR-FE-008`
- **Problema:** A Server Action é exposta sem chamada a `getSession` (além de não usar `safeParse`/Factory e manter `try/catch` local), permitindo invocação sem autenticação.
- **Ação esperada:** Adicionar validação de sessão (`getSession`) na borda antes de qualquer processamento e alinhar ao pipeline da `DIR-FE-008`.

### [BUG-002] Server Pages privadas sem checagem explícita de sessão

- **Arquivos:**
  - `app/(private)/wallets/@modal/(.)create/page.tsx`
  - `app/(private)/cards/@modal/(.)create/page.tsx`
  - `app/(private)/playground/statement/page.tsx`
- **Regra violada:** `DIR-FE-002`
- **Problema:** As páginas não verificam sessão nem redirecionam para `/login` quando ausente.
- **Nota de verificação:** Verificar se `proxy.ts` ou o layout `(private)` já bloqueiam o acesso não autenticado antes de avaliar a severidade; independentemente disso, manter a checagem explícita nas páginas conforme `DIR-FE-002`.
