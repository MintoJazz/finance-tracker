# Perfil do parcelamento: atritos da etapa de frontend

## Até o checkpoint

- Etapa: não diz o que vale a seção sem número do arquivo de decisões ("Escolhas minhas"); pelo passo 1 o padrão vence, e o selo e a faixa cinza do card saem diferentes do escrito lá.
- Etapa: o passo 5 não cita como se chega à tela (lista, vínculos, breadcrumb, endereço); isso mexe fora dela e até em outro módulo.
- Etapa: não diz como conferir o passo 6 (login, dados e como obter os estados atrasado, quitado e arquivado).
- Etapa: "o visual vem das irmãs" não ajuda com cartão e carteira, que mostram extrato; para a lista por ano só a recorrência serve.
- Entradas: a decisão 7 diz "não há botões de pagar ou receber" e a imagem só mostra "…", mas o app põe "Receber" e "Pagar" em todas as páginas.
- Entradas: o contrato não separa "não encontrado" de outra falha (`DIR-FE-002`); só dá para distinguir pelo texto da mensagem.
- Entradas: `DIR-FE-024` e o teste dos vínculos afirmam que parcelamento não tem página; a tela deixa os dois desatualizados.

## Execução e conferência

- Etapa: "Pronta quando todo número do showcase foi conferido no app" não se cumpre quando o banco não tem os estados; não havia parcela paga, parcelamento quitado nem arquivado.
- Etapa: não diz se vale criar dados no banco para alcançar um estado; não criei.
- Etapa: não dá ferramenta para conferir no app; usei o Chrome sem janela com um roteiro temporário.
- Entradas: o showcase usa o "Fogão" (10 parcelas, 2 pagas), que não existe no banco; a comparação foi por estrutura, não por valores.
- Entradas: abrir um modal pelo perfil troca a trilha para "Parcelamentos › Editar nome", sem o nome; as rotas dos modais apontam para a listagem, e a listagem também as usa.
- Padrão: a página "não encontrado" é a padrão do Next, em inglês.
- Padrão: a barra de progresso em 0 pagas quase some no fundo do card.
- Correções suas depois do checkpoint: nenhuma (aprovado com "sim").
- Correções minhas: o `ErrorView` exige texto, e o `typecheck` acusou; `architecture.md` também citava parcelamento sem página, o que o checkpoint não listou.
