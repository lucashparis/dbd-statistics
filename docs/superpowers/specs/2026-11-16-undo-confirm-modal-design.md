# Modal de confirmação ao reverter um lançamento — Design

Data: 2026-11-16 · Tamanho: mudança pequena · Status: aguardando aprovação

## Intenção e porquê

Hoje "Undo Win" e "Undo Loss" no grid de killers apagam uma partida no primeiro clique, sem confirmação. O pedido do dono é ter uma confirmação antes de remover uma partida, para não apagar sem querer e saber que a remoção foi intencional.

## Escopo

**Dentro:** os botões "Undo Win" e "Undo Loss" do `KillerCard` (grid de killers, modos survivor e killer).

**Fora (non-goals):**
- Timeline da crew ([CrewCard.tsx](../../../src/components/organisms/CrewCard.tsx)) e da streak legada ([TeamStreakCard.tsx](../../../src/components/organisms/TeamStreakCard.tsx)). Já têm confirmação inline e não mudam.
- Toast de sucesso ou qualquer feedback pós-servidor. Decidido: **opção A**, só o modal. O modal fecha ao confirmar e o contador cai na hora (update otimista), como hoje.
- Mudar a rota de undo, o hook `useKillers` ou a semântica "remove a última partida lançada manualmente".
- Confirmar o remover perfil e outras ações destrutivas.

**Anti-goal:** o undo ficar mais lento ou perder o update otimista com rollback.

## Estado atual (ancorado no código)

- [ActionButtons.tsx:67-92](../../../src/components/molecules/ActionButtons.tsx) — dois botões ghost que chamam `onUndoWin(killerId)` / `onUndoLoss(killerId)` direto; desabilitados quando `readOnly` (temporada passada).
- [KillerCard.tsx:79-90](../../../src/components/organisms/KillerCard.tsx) — repassa `onUndoWin`/`onUndoLoss` ao `ActionButtons`; tem `killer.name`, `wins`, `losses`.
- `useKillers` — undo é mutation otimista com rollback; erro vira toast; usuário banido recebe o toast de ban.
- Rota `PATCH /api/killers/[id]/{win,loss}/undo` — apaga a última partida do resultado com `teamId: null` na janela da temporada. Se não houver, responde 200 e não faz nada. O filtro é só `teamId: null`: partidas do streak legado ficam de fora, **mas as projeções de partidas de crew (`crewMatchId` preenchido, sem `teamId`) entram** e podem ser apagadas por aqui (corrigido após a revisão final; a primeira versão desta spec dizia o contrário).
- `@radix-ui/react-dialog` já é dependência; [ProfileDialog.tsx](../../../src/components/organisms/ProfileDialog.tsx) é o único dialog e dá o estilo do overlay/conteúdo.

## Abordagens consideradas

1. **`ConfirmDialog` genérico + estado `pendingUndo` no `KillerCard` — escolhida.** O `KillerCard` já tem os dados do killer; o contrato do `ActionButtons` não muda; dialog fechado não renderiza nada.
2. Um único dialog no `KillerGrid`. Uma instância só, mas o estado sobe, o grid resolve o killer por id e as props atravessam mais camadas.
3. Confirmação dentro do `ActionButtons`. Ele não conhece o nome do killer; exigiria props novas e reescrita dos testes.

## Design

**`ConfirmDialog`** (molecule, `src/components/molecules/ConfirmDialog.tsx`), sobre `@radix-ui/react-dialog` (sem dependência nova):
- Props: `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `onConfirm`. O botão de confirmar usa a variante `primary` (blood sólido); sem prop de variante, por YAGNI.
- `role="alertdialog"`; foco inicial no botão **Cancel**; Esc, clique no overlay e Cancel fecham sem confirmar.
- Confirmar chama `onConfirm()` e fecha o dialog no mesmo gesto.
- Visual alinhado ao `ProfileDialog` (overlay `bg-black/70`, conteúdo `bg-surface`, tokens do tema, sem hex cru).

**`KillerCard`:**
- Novo estado local `pendingUndo: "win" | "loss" | null`.
- Passa ao `ActionButtons` `onUndoWin={() => setPendingUndo("win")}` e `onUndoLoss={() => setPendingUndo("loss")}`. O `ActionButtons` continua chamando seus handlers com `killerId`.
- Renderiza o `ConfirmDialog`. Ao confirmar, chama `onUndoWin(killer.id)` ou `onUndoLoss(killer.id)` (as props originais) e zera `pendingUndo`.

**Texto (UI em inglês):**
- Título: `Undo last win?` / `Undo last loss?`
- Descrição: `This removes your most recent {win|loss} logged with {killer.name} in the selected period.` (sem promessa sobre crew/streak, pelo motivo acima)
- Botões: `Cancel` e `Undo win` / `Undo loss`.
- O modal **não** mostra "antes → depois" da contagem: os contadores do card incluem partidas de crew/streak, e o undo apaga a mais recente lançada, que pode ser uma projeção de crew; o número poderia estar errado.
- Ao fechar sem confirmar (Cancel/Esc), o foco volta ao botão que abriu o modal (`onCloseAutoFocus` repassado pelo `ConfirmDialog`). Após confirmar, o botão fica em loading/desabilitado e o foco não é movido para outro controle (evita parar sobre o botão Win).
- Texto de descrição do modal em `text-gray-300` (contraste ≥ 4.5:1, regra do CLAUDE.md).

**Casos de borda:**
- `readOnly` (temporada passada): botões já desabilitados, o modal nunca abre.
- Contagem zerada (`wins === 0` / `losses === 0`): o botão de undo correspondente fica desabilitado e o modal não abre, porque a rota seria um no-op silencioso. Decisão minha, pequena e reversível; `ActionButtons` ganha `canUndoWin`/`canUndoLoss` (default `true`).
- Usuário banido: o modal abre normalmente; ao confirmar, o `useKillers` já mostra o toast de ban antes de qualquer update otimista. Sem tratamento extra.
- Confirmar fecha o modal na hora, então não há duplo envio; o spinner atual do botão continua como indicador de pendente.

## Fica para o builder

- Variante visual do botão de confirmar (usar tokens `blood`/`emerald` já usados nos botões de undo).
- Nome exato das props de `ConfirmDialog` e dos ids para testes.

## Entrega (DoD do CLAUDE.md)

- Testes co-localizados: `ConfirmDialog.test.tsx` (renderiza, Cancel/Esc não confirmam, confirmar chama `onConfirm`, foco inicial no Cancel); `KillerCard.test.tsx` (clicar Undo abre o modal sem chamar o handler; Cancel não chama; confirmar chama com o id certo; contagem zero não abre); `ActionButtons.test.tsx` (botão desabilitado com `canUndo*=false`).
- Entrada no `ENTRIES` de [changelog.ts](../../../src/lib/changelog.ts): data `2026-11-16`, descrição em inglês, `requestedBy: "Community"`.
- `npm run test`, `npm run lint`, `npx tsc --noEmit` verdes.
