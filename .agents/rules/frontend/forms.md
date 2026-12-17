# Diretrizes de Frontend: formulários

Nível: **formulários e wizards**: schemas por operação, `useFormContext` e estados de envio.

## [DIR-FE-010] Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- **Escopo:** `features/**`, `domain/*/ui/**`, `features/*/schemas/**`, `domain/*/models/**` e, enquanto existirem, `modules/<modulo>/ui/**` (formulários, wizards e hooks de form) e schemas de entrada associados.
- **Invariante:** Cada operação de formulário (`Create`, `Update`, `Adjust`) usa seu próprio schema Zod; wizards multi-step compartilham estado via `FormProvider`/`useFormContext` e validam cada etapa com sub-schema (`.pick()`), nunca acessando `.shape.<campo>` diretamente.
- **Gatilho (WHEN):** Ao criar ou alterar formulários React Hook Form ou wizards multi-step em um módulo.
- **Ação obrigatória (THEN):** Declarar schema dedicado por operação (podendo derivar de um schema base via `.pick()`, `.omit()` ou `.extend()`). Em wizards, envolver as etapas em `FormProvider`, consumir via `useFormContext` e validar cada step com sub-schema explícito.
- **Antipadrão (NEVER):** Reutilizar `Create*Schema` ou schema genérico único em formulários de edição; acessar `schema.shape.<campo>` para validar campos individuais em wizards.
- **Por quê:** Evita acoplamento acidental entre criação e edição quando os campos divergem e impede quebras em tempo de execução quando schemas passam a usar `.refine()` ou `.superRefine()`.
- **Legado que viola:** `cards`, `categories`, `operations` — ver a seção `DIR-FE-010` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** check:rules + revisão — `DIR-FE-010/schema-shape`. Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U14

## [DIR-FE-012] Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- **Escopo:** `features/**`, `domain/*/ui/**`, `components/form/**` (formulários, wizards e views com carregamento assíncrono/Suspense); e, enquanto existirem, `modules/<modulo>/ui/**`.
- **Invariante:** Todo botão de submit (incluindo o passo final de wizards) desabilita e exibe `Loader2` lendo `isSubmitting` do próprio hook (`useWizard` ou `formState.isSubmitting`); carregamentos assíncronos client-side ou via `Suspense`/`loading.tsx` exibem Skeleton dedicado.
- **Gatilho (WHEN):** Ao implementar formulários, wizards multi-step ou estados de carregamento visíveis em views.
- **Ação obrigatória (THEN):** Consumir `isSubmitting` diretamente de `useWizard` ou `formState.isSubmitting` para bloquear o botão e exibir `Loader2`. Criar e renderizar um Skeleton dedicado (ex.: `ProfileSkeleton`) sempre que houver carregamento assíncrono no cliente ou boundary de `Suspense`/`loading.tsx`.
- **Antipadrão (NEVER):** Deixar forms ou wizards sem controle de `isSubmitting`/`Loader2` (ou dependendo de prop opcional fácil de esquecer); exibir tela vazia, empty state ou spinner genérico solto no lugar de Skeleton em carregamentos de view/perfil.
- **Por quê:** Previne duplo submit em operações de escrita e mantém feedback visual consistente sem saltos de layout.
- **Legado que viola:** `recurrences`, `cards`, `categories`, `installments` — ver a seção `DIR-FE-012` em `.agents/backlog/refactor/modules/<módulo>.md`.
- **Regime:** código novo obrigatório, legado em catraca
- **Relevância:** média
- **Verificação:** revisão — Estado de envio e Skeleton. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** matriz UI, U16
- **Implementa:** `DIR-UX-002`, `DIR-UX-003`
