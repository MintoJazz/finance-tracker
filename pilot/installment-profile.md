# Entrada do design: perfil do parcelamento

> Piloto da etapa de contrato. Escrito à mão no lugar da etapa de design.
> ✏️ = confirme ou corrija · ❓ = decida antes de rodar o piloto.

## Objetivo da tela

Gerenciar um parcelamento: ver quanto falta, o andamento e todas as parcelas, com acesso às ações do parcelamento.

## Referência

Layout do perfil de recorrência com ciclos.

## Superfícies

### Cabeçalho

- **Dados:** nome do parcelamento, categoria, tipo (em fatura de cartão / mês a mês) e cartão, quando for em fatura.
- **Ações:** as mesmas do menu da listagem: editar nome, trocar categoria, ajustar valores e parcelas, ajustar vencimento, trocar cartão (só em fatura) e arquivar (encerramento irreversível, `DIR-DOM-041`).
- Botões Receber/Pagar no cabeçalho: não

### Card lateral

- **Dados:**
  - **Principal:** saldo devedor, com o "olho" para ocultar.
  - **Secundários:** progresso "X de N pagas", próximo vencimento e término.
- ❓ O que conta como "paga" numa parcela no cartão (a parcela vai para a fatura do cartão)?
  - Resposta: "Transferida" enquanto a fatura dela está aberta; "Paga" quando essa fatura é quitada (saldo zero). Pagamento parcial não marca nenhuma parcela como paga. Registrado em `DIR-DOM-022`.

### Lista de parcelas

- **Dados por parcela:** vamos seguir o componente padrão de listagem de ciclos (definir possiveis variações necessárias)
- **Comportamento:** lista completa, de uma vez (finita, sem paginação).
- ❓ Filtros: tem algum? Seletor de ano?
  - Resposta: só um seletor de ano. A lista do ano vem completa; o ano funciona como horizonte, que é a exceção de paginação da `DIR-ARQ-001`.
- ❓ Mostrar as parcelas futuras junto com as passadas?
  - Resposta: sim, de forma sequencial
- **Ações por parcela:** nenhuma (fora de escopo).

## Estados

Padrão do projeto, não precisa decidir: carregando (`DIR-UX-003`), não encontrado e erro, com a lista falhando sozinha (`DIR-UX-005`). Arquivado: sinalizado, só consulta, sem restaurar e sem ações de ajuste (`DIR-UX-008` com a exceção da `DIR-DOM-041`).

Específicos desta tela:

- **Situação do parcelamento:** seguir a listagem. São três situações: Ativo, Atrasado e Quitado. Atraso tem prioridade sobre quitado. Quando quitado, o próximo vencimento mostra "Quitado".

## Fora de escopo

- Tela de perfil da parcela.
- Ações por parcela.
- Histórico de ajustes e estornos.
