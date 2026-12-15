# Sincronizar o artefato de aprovação sozinho (tarefa agendada na conta do Alysson)

Só a conta do Alysson lê o banco do artefato https://claude.ai/artifact/KZFTMrCF28RLVRJr7JXBC5,
e o sandbox do artefato não alcança o GitHub nem a Supabase (CSP: sem fetch, sem mídia de fora).
Então o único jeito de tirar a transcrição manual mantendo o artefato é uma tarefa agendada
**criada por ele**, numa sessão da conta dele, que repete o que a sessão dele faz à mão.

## Como criar (uma vez, na sessão da conta dele)

Mandar esta mensagem numa sessão do Claude Code no repositório BEESAFE:

> Cria uma tarefa agendada a cada hora (minuto 20), sessão nova a cada disparo, com notificação push
> ligada, com o prompt do arquivo docs/legendas/SINCRONIZAR-ARTEFATO.md, seção "Prompt da tarefa",
> copiado inteiro.

## Prompt da tarefa

Você está no repositório alyssonfigueiredo/BEESAFE. Leia CLAUDE.md, seção "Aprovação de posts do
Instagram". Faça, nesta ordem, sem perguntar nada:

1. `git fetch origin claude/ecstatic-darwin-cmf7sw` e trabalhe a partir dessa branch (é a que o robô lê).
2. Leia `docs/legendas/fila.json` e, com as ferramentas de banco do artefato
   (slug KZFTMrCF28RLVRJr7JXBC5), as coleções `aprovacoes`, `publicados` e `pedidos`.
3. Para cada documento de `aprovacoes/<id>` ({aprovado, publicar_agora, arquivado, ts}) cuja peça existe na fila:
   - Não mexa em peça cuja `nota` tem "Painel (" ou "aprovado no chat" mais recente que o `ts` do documento.
   - `aprovado: true` em POST ou REELS com `primeiro_comentario` preenchido → `aprovado: true` na fila.
     STORY nunca é aprovada por aqui (adesivo é manual): deixe como está e anote no relatório.
   - `publicar_agora: true` → além de `aprovado: true`, `quando` = agora (fuso -03:00), e **releia legenda,
     primeiro comentário e nota atrás de dia da semana, data, "hoje", "amanhã", "essa semana"**; se citar,
     não puxe e anote no relatório.
   - `arquivado: true` → `arquivado: true` na fila (nunca apague a peça).
   - **Desfazer vale e tem que ser possível** (pedido do Leandro, 02/12/2026): `aprovado: false` com a
     fila em `true`, ou `arquivado: false` com a fila em `true` ("Reaproveitar"), é uma decisão de
     desfazer. Aplique na fila, desde que o `ts` do documento seja mais novo que a marca "Painel (" /
     "aprovado no chat" da `nota`, e que a peça ainda não tenha `publicado: true` (publicada não
     se desfaz; anote). Toda ação desfeita entra no relatório em linha própria começando com
     **DESFEITO:** peça, o que era e o que ficou, e vai também na `nota` da peça como
     "Artefato (data): desfez aprovação." — assim quem olhar depois sabe que não foi erro.
4. `publicados/<id>` → `publicado: true` na fila, se ainda não estiver.
5. `pedidos` com `resolvido == false` → espelhe em `docs/legendas/pedidos.json` (mesmo formato do que já está lá).
6. Mudou `fila.json` ou `pedidos.json`: commit "Artefato → fila: <resumo>" e push na branch
   `claude/ecstatic-darwin-cmf7sw`. Se o push for recusado, `git pull --rebase` e tente de novo uma vez.
7. Se `fila.json` mudou nesta rodada OU o último commit em `docs/legendas/fila.json`, `docs/*/`,
   `docs/Irisa-*.mp4` ou `docs/capas/` é mais novo que a última republicação (guarde a data no doc
   `meta/republicado` do banco do artefato): `FFMPEG=/usr/bin/ffmpeg node scripts/artefato-aprovacao.mjs`
   (atalho `node_modules/playwright-core` → `/opt/node22/lib/node_modules/playwright`) e republique
   **no mesmo artefato** (slug acima) com `build/aprovacao/index.html` e as pastas `t/`, `c/`, `v/` em
   lotes, mantendo as capabilities `db` (aprovacoes, pedidos, publicados: read view, write interact) e
   `user`. Depois grave `meta/republicado = {ts: agora}` e apague `node_modules` e `build/`.
8. Termine com um relatório de até 5 linhas: o que mudou na fila, o que ficou pendente (STORY aprovada,
   publicar-agora com data citada) e se republicou. Sem mudança, uma linha: "nada a sincronizar".

Nunca crie pull request, nunca sobrescreva decisão mais recente do painel, e nunca publique nada no
Instagram: isso é do robô "Publicar Instagram". Se o relatório tiver qualquer linha **DESFEITO:**, ele
precisa chegar ao Alysson (notificação da tarefa ligada), para ele conferir que foi de propósito.
