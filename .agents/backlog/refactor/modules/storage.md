# Migração: `storage`

- **Status:** em validação (falta conferir o avatar do cadastro no navegador com MinIO)
- **Ordem:** 9
- **Depende de:** `space` e `auth` (legados, até o fim)

## Destino previsto

- `domain/storage/` (models, core, infra, `ui/use-upload.ts`) e as features `upload-file` e `cleanup-stale-uploads`. Detalhe em "Mapa de destino".

## Pipeline

- [x] **1. Casos de seed e mapa.** Mapa aprovado em 22/12/2026, com as propostas das dúvidas 1 a 6. Desvio: o módulo de seed roda em `test` e `dev` (a integração usa o banco do `dev`, como os outros fixtures). Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs `node:test` dos 3 use cases, integração do repositório em `tests/integration/attachment-repository.integration.spec.ts` (movido para `domain/storage/infra/repositories/` na etapa 3), seed `storage-fixtures`; bug de `ENTRY_RECEIPT` corrigido (`canManageBalances`). Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** Falta só a conferência manual (ver "Validação"). `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [x] `request-upload` (sem `console.warn` na negação de permissão e sem `partyId`/`contextId`)

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `confirm-upload.action.ts` e `request-upload.action.ts` sem `safeParse`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] `catch` sem `console.error` ou vazando `error.message` em `storage/ui/hooks/use-upload.ts`

## Mapa de destino

Etapa 1, levantado em 22/12/2026. Aguarda aprovação e resposta às dúvidas (seção 12) antes de qualquer `git mv`.

### 1. Árvore ATUAL

```
modules/storage/
├── models/
│   └── attachment.schema.ts                  # enums, RequestUpload/ConfirmUpload/Attachment (Zod)
├── application/
│   ├── interfaces/
│   │   ├── attachment-repository.interface.ts   # IAttachmentRepository + CreatePendingAttachmentDTO (1:1)
│   │   ├── file-storage.interface.ts            # IFileStorage + params/metadata (1:1)
│   │   └── space-access-provider.interface.ts   # ISpaceAccessProvider (embrulha o use case legado do space)
│   ├── policies/
│   │   └── upload-policies.ts                   # UPLOAD_POLICIES, MIME_TO_EXTENSION, SessionContext (puro)
│   └── use-cases/                               # classes com try/catch local
│       ├── request-upload.use-case.ts
│       ├── confirm-upload.use-case.ts
│       └── cleanup-stale-uploads.use-case.ts
├── infra/
│   ├── factories/storage.factory.ts             # classe estática StorageFactory
│   ├── mappers/attachment.mapper.ts             # 1:1 trivial
│   ├── repositories/attachment-prisma.repository.ts   # métodos de protótipo, cliente no construtor
│   ├── storage/s3-file-storage.ts               # adaptador S3 (presign, head, delete)
│   └── scripts/cleanup.ts                       # script avulso (não está no package.json)
└── ui/
    ├── actions/
    │   ├── request-upload.action.ts             # SessionHandler legado, sem safeParse
    │   └── confirm-upload.action.ts             # idem
    └── hooks/use-upload.ts                      # uploadFile() + useUpload(); 3 passos (pedir, PUT, confirmar)

app/api/cron/cleanup-stale-uploads/route.ts      # POST/GET, usa StorageFactory
```

### 2. Árvore NOVA

```
domain/storage/
├── models/
│   ├── attachment.schema.ts                  # enums, Attachment, RequestUpload/ConfirmUpload/CreatePendingAttachment (Zod + z.infer)
│   └── file-storage.schema.ts                # StorageObjectMetadata, CreateUploadUrlParams (Zod)
├── core/
│   ├── upload-policies.ts (+spec)            # UPLOAD_POLICIES, MIME_TO_EXTENSION, validateUploadRequest, buildAttachmentKey
│   └── attachment-rules.ts (+spec)           # canConfirmAttachment (dono, status), matchesStoredObject (tamanho/mime), staleThreshold, chunk
├── infra/
│   ├── instances.ts                          # attachmentRepository, fileStorage
│   ├── repositories/
│   │   ├── attachment-prisma.repository.ts   # class fields, DbClient; create/findById/markConfirmed/delete/findStalePending
│   │   └── attachment-prisma.repository.integration.spec.ts   # perfil `test`
│   └── storage/s3-file-storage.ts            # adaptador S3, class fields
└── ui/
    └── use-upload.ts                         # hook que recebe as duas actions por parâmetro (ver Dúvida 1)

features/upload-file/                         # operação sem tela: pedir URL, enviar, confirmar
├── factory.ts                                # requestUpload, confirmUpload (server-only)
├── use-cases/
│   ├── request-upload.use-case.ts (+spec)
│   └── confirm-upload.use-case.ts (+spec)
├── actions/
│   ├── request-upload.action.ts              # sessão → safeParse → factory → Result
│   └── confirm-upload.action.ts
└── schemas/                                  # só se a action precisar de um schema próprio (senão, models do domain)

features/cleanup-stale-uploads/               # capacidade (DIR-APP-006), sem UI e sem action
├── factory.ts                                # cleanupStaleUploads
└── use-cases/cleanup-stale-uploads.use-case.ts (+spec)

app/api/cron/cleanup-stale-uploads/route.ts   # fica; passa a chamar a factory da feature
scripts/cleanup-stale-uploads.ts              # só se o script avulso for mantido (Dúvida 4)

prisma/seed/modules/storage-fixtures.ts       # perfil `test`
prisma/seed/factories/attachment.factory.ts
prisma/seed/presets/storage-fixtures.preset.ts
```

### 3. Comparação lado a lado, arquivo por arquivo

| Atual | Destino | Observação |
| --- | --- | --- |
| `models/attachment.schema.ts` | `domain/storage/models/attachment.schema.ts` | `git mv`; ganha `CreatePendingAttachment` (hoje é DTO da interface) |
| `application/interfaces/attachment-repository.interface.ts` | **apagar** | interface 1:1 (`DIR-ARQ-019`); o DTO vira schema em `models/`; as `Deps` dos use cases substituem a interface |
| `application/interfaces/file-storage.interface.ts` | **apagar** | idem; os tipos de params e metadata viram `models/file-storage.schema.ts` |
| `application/interfaces/space-access-provider.interface.ts` | **apagar** | substituído por `findSpaceAccess` nas `Deps` (`DIR-APP-003`, `DEC-014`) |
| `application/policies/upload-policies.ts` | `domain/storage/core/upload-policies.ts` | regra pura (`DIR-CORE-003`); `SessionContext` some e passa a usar `Session` de `types/` |
| `application/use-cases/request-upload.use-case.ts` | `features/upload-file/use-cases/request-upload.use-case.ts` | `makeRequestUpload(deps)`; validação de mime/tamanho e montagem da chave vão para `core/` |
| `application/use-cases/confirm-upload.use-case.ts` | `features/upload-file/use-cases/confirm-upload.use-case.ts` | `makeConfirmUpload(deps)`; comparação com o objeto guardado vai para `core/` |
| `application/use-cases/cleanup-stale-uploads.use-case.ts` | `features/cleanup-stale-uploads/use-cases/cleanup-stale-uploads.use-case.ts` | `makeCleanupStaleUploads(deps)`; `BATCH_SIZE`, limiar de 1h e `chunk` vão para `core/` |
| `infra/factories/storage.factory.ts` | **apagar** | substituída por 2 `factory.ts` (`DIR-APP-005`); `makeFileStorage()` vira `fileStorage` em `instances.ts` |
| `infra/mappers/attachment.mapper.ts` | **apagar** | 1:1 trivial (`DIR-INFRA-004`); o repositório devolve o registro com `select` explícito |
| `infra/repositories/attachment-prisma.repository.ts` | `domain/storage/infra/repositories/attachment-prisma.repository.ts` | class fields, `DbClient`; `findStalePending` fica aqui (é leitura para escrever, `DIR-INFRA-001`), então não há `queries` |
| `infra/storage/s3-file-storage.ts` | `domain/storage/infra/storage/s3-file-storage.ts` | class fields; sem spec (depende de rede) |
| `infra/scripts/cleanup.ts` | `scripts/cleanup-stale-uploads.ts` ou **apagar** | Dúvida 4 |
| `ui/actions/request-upload.action.ts` | `features/upload-file/actions/request-upload.action.ts` | `getSession` de `lib/server/session`, `safeParse`, factory (fecha `DIR-FE-008`) |
| `ui/actions/confirm-upload.action.ts` | `features/upload-file/actions/confirm-upload.action.ts` | idem |
| `ui/hooks/use-upload.ts` | `domain/storage/ui/use-upload.ts` | Dúvida 1; `catch` com `console.error`, sem vazar `error.message` (fecha `DIR-FE-011`) |
| `app/api/cron/cleanup-stale-uploads/route.ts` | mesmo caminho | só troca o import para a factory |

### 4. Features

| Feature | Classe | Por quê |
| --- | --- | --- |
| `upload-file` | operação sem UI própria (`DEC-015`): 2 actions públicas, chamadas por um hook de outra tela | pedir URL e confirmar são o mesmo gesto do usuário em duas idas ao servidor |
| `cleanup-stale-uploads` | capacidade (`DIR-APP-006`) | sem sessão e sem UI; chamada pela rota de cron |

Nenhuma feature tem tela ou formulário, então **não há árvore de UI** (`view/`, blocks, components) para aprovar. Não há peças promovidas para `domain/storage/ui/` além do hook, nem pares de features a comparar (as duas features não têm UI).

### 5. Regras puras para `core/`

- `upload-policies.ts`: `UPLOAD_POLICIES`, `MIME_TO_EXTENSION`, `validateUploadRequest(purpose, mimeType, size)` (tipo permitido e limite de tamanho) e `buildAttachmentKey(policy, session, id, mimeType)`.
- `attachment-rules.ts`:
  - `canConfirmAttachment(attachment, partyId)`;
  - `matchesStoredObject(attachment, head)`, com as 3 mensagens de divergência;
  - `staleThreshold(now)` (1 hora);
  - `chunk(list, size)` para o lote de 20.

### 6. Arestas com outros módulos

**O que storage usa:**
- `modules/space` (`GetSpaceAccessUseCase`, `PrismaContextMembersRepository`): substituído por `findSpaceAccess` de `domain/space` (`contextMemberQueries` + `resolveSpaceAccess`). Não gera aresta na allowlist.
- `modules/auth` (`SessionHandler`) nas 2 actions: substituído por `getSession` de `lib/server/session`. Sem aresta.

**Quem usa storage (consumidores que trocam de import, todos em `modules/auth`, que não é congelado):**
- `modules/auth/infra/factories/auth.factory.ts`: troca `PrismaAttachmentRepository` e `StorageFactory.makeFileStorage()` por `attachmentRepository` e `fileStorage` de `domain/storage/infra/instances` (permitido por `DIR-ARQ-023`).
- `modules/auth/application/use-cases/update-avatar.use-case.ts` e `get-profile.use-case.ts`: usam `IAttachmentRepository` e `IFileStorage`, que serão apagadas. Ajuste mecânico: tipos locais mínimos (`findById`, `createDownloadUrl`) e `Attachment` de `domain/storage/models`.
- `modules/auth/ui/components/signup-form/steps/signup-avatar-step.tsx`: troca `useUpload` pelo novo hook, passando as actions.
- `app/api/cron/cleanup-stale-uploads/route.ts`.
- `modules/operations`: **nenhum uso**. Nada a registrar em `operations/inbox.md`.

### 7. Dados de outro domínio (`DIR-ARQ-024`)

Nenhum. O acesso ao espaço (`findSpaceAccess`) é uma leitura de `domain/space`, não um valor exibido.

### 8. Casos de seed

Hoje não há seed de `Attachment`. Storage não tem tela, então não existem estados de tela (vazio/arquivado). Os casos servem à rede de segurança e às integrações:

- Módulo `storage-fixtures` (`prisma/seed/modules/`), só no perfil `test`, com factory `attachment.factory.ts` e preset com chaves estáveis.
- Fixtures:
  - `PENDING` antigo (mais de 1 h);
  - `PENDING` recente;
  - `CONFIRMED` de avatar;
  - `CONFIRMED` de comprovante com `contextId`.
- Specs de integração do repositório: `findStalePending` (filtra por status e `createdAt <= limiar`), `findById`, `markConfirmed`, `delete`.
- O invariante `attachment-confirmation` (`DIR-DB-034`) em `prisma/invariants` já cobre as fixtures, porque `CONFIRMED` precisa de `confirmedAt` e `PENDING` não pode ter.
- Fora do perfil `dev`: as chaves não existem no bucket e dariam imagem quebrada. Se você quiser, o avatar pode entrar no `dev` com a imagem enviada ao MinIO (Dúvida 5).

### 9. Dívida legada: em qual etapa fecha

| Item | Etapa |
| --- | --- |
| `DIR-ARQ-005`: `request-upload` sem `console.warn` e sem `partyId`/`contextId` na negação | 4 (`runWithSpaceAccess`) |
| `DIR-ARQ-008`: faltam specs de use cases, serviços puros e mappers com lógica | 2 (caracterização), 3 (core), 4 (Vitest) |
| `DIR-FE-008`: actions sem `safeParse` | 5 |
| `DIR-FE-011`: `catch` sem `console.error` / vazando `error.message` no hook | 6 |

Allowlist: sai a entrada `DIR-ARQ-008/write-use-case-without-spec` dos 3 use cases (`scripts/check-rules/allowlist.json` linhas 32-34), na etapa 7.

### 10. Preparação para `operations`

- `modules/operations` não usa storage: não há ajuste mecânico lá.
- A escrita é de uma tabela só e não roda dentro de transação de outro: **não** exponho `bindAttachmentRepository`. Se uma operação precisar anexar comprovante (`ENTRY_RECEIPT`), cria-se na hora.
- Peças de UI de escolha ou formulário: nenhuma (o upload de comprovante ainda não tem UI).
- Regras puras que uma operação vai precisar: `UPLOAD_POLICIES` e `validateUploadRequest` já ficam em `core/`.
- Inbox: nenhum item.

### 11. Achados no inventário

1. **Bug: `ENTRY_RECEIPT` nunca consegue subir.** A política exige a permissão `canEditEntries`, que o comentário do código chama de "palpite". O acesso devolvido só tem `canViewBalances` e `canManageBalances`. O `permissions["canEditEntries"]` é sempre `undefined`, então todo pedido de comprovante cai em "Sem permissão". Ninguém chama `ENTRY_RECEIPT` hoje, e por isso não apareceu. Etapa 2: spec que prova a falha. Correção na mesma etapa (Dúvida 2).
2. **Ramo morto:** "Contexto financeiro não especificado". A `Session` real sempre traz `contextId` (número), então o ramo nunca roda. Some com a troca de `SessionContext` por `Session`.
3. **Cleanup órfão:** `infra/scripts/cleanup.ts` não está em nenhum script do `package.json`, e não há `vercel.json`. Só a rota de cron chama a limpeza (Dúvida 4).
4. **Cleanup apaga registro do banco só se o objeto foi apagado do S3.** Se a exclusão no S3 falhar, o registro `PENDING` fica e é tentado de novo na próxima execução. Isso é intencional e a caracterização da etapa 2 vai travar o comportamento.

### 12. Dúvidas (cada uma com proposta)

1. **Onde mora o hook `use-upload`?**
   - Quem usa hoje é `modules/auth` (legado). O legado só pode importar de `domain/*` e `features/*` pelas portas públicas (factory, `models`, `core`, `ui`, actions). Hook de feature não é porta.
   - `components/` e `hooks/` globais não podem importar `features` (`DIR-FE-031`).
   - **Proposta:** `domain/storage/ui/use-upload.ts`, recebendo `requestUpload` e `confirmUpload` por parâmetro (mesmo padrão da busca de ícones em `categories`, `DEC-027` item 2). O consumidor importa as actions de `features/upload-file/actions` e passa. O hook não tem action nem busca de dados dentro.
2. **Qual permissão `ENTRY_RECEIPT` exige?**
   - **Proposta:** `canManageBalances` (é a que o espaço tem para escrever em lançamentos; OWNER e ADMIN). Mantém `ENTRY_RECEIPT` mesmo sem consumidor, porque o enum e a política existem no banco.
   - Alternativa: tirar `ENTRY_RECEIPT` até existir tela de comprovante. Isso mexe no enum do Prisma, então não recomendo.
3. **Use case sem acesso ao espaço (confirmar, limpar, e `AVATAR` no pedido):** `runWithSpaceAccess` sempre checa acesso, e `check:rules` proíbe `try {` em use case. Sem helper, erro inesperado (ex.: S3 fora do ar no `head`) escapa para a action.
   - **Proposta:** extrair de `runWithSpaceAccess` o trecho de captura (`DomainError` → `failure`, erro inesperado → `console.error` + mensagem genérica) para `lib/server/run-safely.ts`, que `runWithSpaceAccess` passa a usar. Os use cases sem acesso ao espaço usam `runSafely`. No pedido de upload, `AVATAR` usa `runSafely` e `ENTRY_RECEIPT` usa `runWithSpaceAccess`.
   - É uma primitiva nova em `lib/server/` e toca `DIR-APP-002`/`003`. Preciso da sua aprovação.
4. **Destino do script `cleanup.ts`.**
   - **Proposta:** apagar, porque ninguém o chama e a rota de cron cobre o caso. Se você roda esse script à mão, ele vai para `scripts/cleanup-stale-uploads.ts` com um script npm.
5. **Seed no `dev`:** só `test` (proposta), ou também um avatar de teste no `dev`?
6. **Uma feature `upload-file` ou duas (`request-upload` e `confirm-upload`)?**
   - **Proposta:** uma, porque a regra "uma pasta por operação" vale e as duas actions só têm sentido juntas (o `confirm` depende do `request`). Se você preferir uma pasta por action, a divisão é mecânica.

## Execução (22/12/2026)

### Desvios do mapa aprovado

- **Seed em `test` e `dev`** (o mapa dizia só `test`): a integração roda no banco do `dev`, como os outros módulos de fixtures.
- **Dúvidas 1 a 6:** seguidas como propostas (hook em `domain/storage/ui/use-upload.ts` recebendo as actions; `ENTRY_RECEIPT` exige `canManageBalances`; `lib/server/run-safely.ts`; `cleanup.ts` apagado; uma feature `upload-file`).
- **`runWithSpaceAccess` agora usa `runSafely`** (mesmo comportamento; `run-with-space-access.spec.ts` continua verde).
- **Ordem da negação em comprovante:** a validação de tipo e tamanho passou para dentro do trabalho, depois da checagem de acesso. Antes era antes. Só muda qual mensagem vem primeiro quando os dois falham.
- **Tipos de resultado** (`RequestUploadResult`, `ConfirmUploadResult`) viraram schemas em `domain/storage/models`, porque a action só pode importar a `factory.ts` da aplicação (`DIR-TRP-001`).
- **Sem `schemas/` em `upload-file`:** as actions usam `RequestUploadSchema` e `ConfirmUploadSchema` do domain.
- **Log perdido:** o `console.warn` de tentativa de confirmar anexo de outro party sumiu (`check:rules` proíbe `console.warn` manual em use case). A negação segue devolvendo "Sem permissão para confirmar este anexo". Se quiser o log, o lugar é um helper de acesso por dono.
- **Ramo morto removido:** "Contexto financeiro não especificado" (a `Session` sempre tem `contextId`).
- **`DownloadUrlProvider` e `AttachmentReader`** são tipos locais em `modules/auth` (ajuste mecânico, as interfaces de storage foram apagadas).

### Dívida e allowlist

- Saíram da allowlist: 3 entradas de `DIR-ARQ-008/write-use-case-without-spec` (storage) e `DIR-FE-020/deep-cross-module-ui` (`signup-avatar-step.tsx`).
- `storage` saiu de "Legado que viola" de `DIR-ARQ-005`, `DIR-ARQ-008`, `DIR-FE-008` e `DIR-FE-011`.
- Nenhuma aresta temporária ficou na allowlist por causa de `storage`.

### Bug corrigido

- `ENTRY_RECEIPT` exigia `canEditEntries`, que o acesso ao espaço não devolve; todo pedido de comprovante era negado. Agora exige `canManageBalances`, com spec em `request-upload.use-case.spec.ts`.

## Validação

- `npm run typecheck`, `npm run check:rules`: verdes.
- `npm test`: 219 (legado) + 568 (Vitest) verdes. `npm run test:integration`: 146 verdes, incluindo o repositório de anexos com as fixtures.
- `npm run db:seed:reset`, `check:seed`, `check:db`: verdes.
- `npm run build`: ok.
- `npm run lint`: 130 problemas antes e depois (nenhum novo; os arquivos tocados passam, exceto o `setState` em efeito de `signup-avatar-step.tsx`, que já existia).
- **Não conferido à mão:** o único fluxo com UI é o avatar do cadastro (`/signup`, passo 2), que precisa do MinIO (`npm run minio:up`) em `localhost:9000`; ele não estava no ar nesta sessão. A rota `/api/cron/cleanup-stale-uploads` também não foi chamada. Conferir: enviar PNG/JPG/WebP até 5 MB (sucesso e foto no perfil), arquivo grande ou de outro tipo (mensagem de erro), pular o passo.

### Árvore final de UI

Não há árvore de tela (sem `view/`, blocks ou components). A UI do módulo é uma peça só:

```
domain/storage/ui/use-upload.ts      hook que recebe requestUpload e confirmUpload por parâmetro
modules/auth/.../signup-avatar-step  consumidor (legado): passa as actions de features/upload-file/actions
```
