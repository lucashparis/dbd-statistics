# Undo Confirmation Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ask for confirmation in a modal before "Undo Win" / "Undo Loss" removes a match from the killer grid.

**Architecture:** A generic `ConfirmDialog` molecule on the existing `@radix-ui/react-dialog`. `KillerCard` owns a `pendingUndo` state, opens the dialog when an undo button is clicked and calls the original `onUndoWin`/`onUndoLoss` only on confirm. `ActionButtons` keeps its contract and gains `canUndoWin`/`canUndoLoss` to disable an undo with nothing to undo. Confirming closes the modal at once; the optimistic update in `useKillers` is untouched.

**Tech Stack:** React 19, TypeScript (strict), Radix Dialog, Tailwind v4 tokens, Vitest + Testing Library.

**Spec:** [docs/superpowers/specs/2026-11-16-undo-confirm-modal-design.md](../specs/2026-11-16-undo-confirm-modal-design.md)

## Global Constraints

- UI copy in English; killer names are rendered verbatim from `killer.name`.
- Modal copy: title `Undo last win?` / `Undo last loss?`; description `This removes your most recent {win|loss} logged with {killer.name} in the selected period. Matches from a crew or streak aren't affected.`; buttons `Cancel` and `Undo win` / `Undo loss`.
- No new dependency: reuse `@radix-ui/react-dialog` (not `react-alert-dialog`). Content has `role="alertdialog"`; initial focus lands on **Cancel**.
- No "before → after" counts in the modal.
- Do not change `useKillers`, the undo routes, or `CrewCard`/`TeamStreakCard`.
- Confirming closes the modal immediately; optimistic update + rollback stay as today.
- Tailwind theme tokens only (no raw hex); `cn()` for conditional classes; no `useCallback`/`useMemo`/`memo` (React Compiler); guard clauses over `else`; no comments unless the WHY is non-obvious.
- Co-located tests are mandatory; `npm run test`, `npm run lint`, `npx tsc --noEmit` green before delivery.
- Changelog entry: date `2026-11-16`, English description, `requestedBy: "Community"`.
- Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Undo with a zero count (`wins: 0` / `losses: 0`) → that undo button is disabled, no modal, no handler call; the other undo stays enabled.
- Read-only past season → undo buttons disabled, the modal never opens.
- Esc, overlay click or Cancel → modal closes and **no** undo handler is called.
- Double click on the confirm button → handler called exactly once.
- The loss modal calls `onUndoLoss` and never `onUndoWin` (and the reverse); title and description follow the pending kind.

## File Structure

- Create `src/components/molecules/ConfirmDialog.tsx` — generic confirm modal (Radix Dialog).
- Create `src/components/molecules/ConfirmDialog.test.tsx`.
- Modify `src/components/molecules/ActionButtons.tsx` — `canUndoWin`/`canUndoLoss` props.
- Modify `src/components/molecules/ActionButtons.test.tsx`.
- Modify `src/components/organisms/KillerCard.tsx` — `pendingUndo` state + dialog wiring.
- Modify `src/components/organisms/KillerCard.test.tsx`.
- Modify `src/lib/changelog.ts` — new first entry in `ENTRIES`.

---

### Task 1: `ConfirmDialog` molecule

**Files:**
- Create: `src/components/molecules/ConfirmDialog.tsx`
- Test: `src/components/molecules/ConfirmDialog.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  interface ConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  }
  export function ConfirmDialog(props: ConfirmDialogProps): React.JSX.Element
  ```
  Confirm click calls `onConfirm()` then `onOpenChange(false)`. Cancel, Esc and overlay click call `onOpenChange(false)` only.

- [ ] **Step 1: Create the feature branch and keep the spec/plan with it**

Run: `git switch -c feat/undo-confirm-modal`
Expected: `Switched to a new branch 'feat/undo-confirm-modal'` (work must not land on `master`).

- [ ] **Step 2: Write the failing tests** in `ConfirmDialog.test.tsx` (render with `vi.fn()` handlers; use `userEvent` for Esc):
  - `renders nothing when closed` — `queryByRole("alertdialog")` is null.
  - `renders title, description and both buttons when open` — `getByRole("alertdialog", { name: "Undo last win?" })`, description text visible, buttons `Cancel` and the `confirmLabel`.
  - `confirm calls onConfirm then closes` — click confirm → `onConfirm` called once, `onOpenChange` called with `false`.
  - `cancel closes without confirming` — click `Cancel` → `onOpenChange(false)`, `onConfirm` not called.
  - `escape closes without confirming` — `await userEvent.keyboard("{Escape}")` → `onOpenChange(false)`, `onConfirm` not called.
  - `focuses Cancel first` — `expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus()`.

- [ ] **Step 3: Run to verify they fail**

Run: `npx vitest run src/components/molecules/ConfirmDialog.test.tsx`
Expected: FAIL (module not found).

- [ ] **Step 4: Implement `ConfirmDialog` in `src/components/molecules/ConfirmDialog.tsx`**

Mirror the overlay/content classes of [ProfileDialog.tsx:230-231](../../../src/components/organisms/ProfileDialog.tsx) with a smaller `max-w-sm`. Use `Dialog.Title` and `Dialog.Description` (styled like ProfileDialog's), set `role="alertdialog"` on `Dialog.Content`. Render **Cancel first** in DOM order (`Button variant="default"`, wrapped in `Dialog.Close asChild`) then the confirm `Button variant="primary"`; no close "X". If Radix does not focus Cancel by itself in the test, add `onOpenAutoFocus` on the content to focus it.

- [ ] **Step 5: Run to verify they pass**

Run: `npx vitest run src/components/molecules/ConfirmDialog.test.tsx`
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add docs/superpowers src/components/molecules/ConfirmDialog.tsx src/components/molecules/ConfirmDialog.test.tsx
git commit -m "feat(confirm): add ConfirmDialog molecule and undo-modal spec/plan"
```

---

### Task 2: `ActionButtons` — disable an undo with nothing to undo

**Files:**
- Modify: `src/components/molecules/ActionButtons.tsx:10-37, 67-92`
- Test: `src/components/molecules/ActionButtons.test.tsx`

**Interfaces:**
- Produces: `ActionButtonsProps` gains `canUndoWin?: boolean` and `canUndoLoss?: boolean`, both default `true`. Their handlers (`onUndoWin(id)`, `onUndoLoss(id)`) and `READ_ONLY_SEASON_HINT` are unchanged.

- [ ] **Step 1: Write the failing tests** appended to `ActionButtons.test.tsx`:
  - `disables Undo win when canUndoWin is false` — `Undo win` disabled, click fires no handler, `Undo loss` enabled.
  - `disables Undo loss when canUndoLoss is false` — mirror.
  - `does not show the read-only hint when only the count disables an undo` — `Undo win` disabled by `canUndoWin={false}` has no `title` attribute.
  - Existing tests must stay green unmodified (`Register win` etc. stay enabled by default).

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/molecules/ActionButtons.test.tsx`
Expected: the three new tests FAIL, existing ones PASS.

- [ ] **Step 3: Implement** — add the two props (default `true`) and set `disabled={readOnly || !canUndoWin}` / `disabled={readOnly || !canUndoLoss}` on the matching undo buttons. `title` stays `hint` (read-only only).

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/molecules/ActionButtons.test.tsx`
Expected: PASS (all).

- [ ] **Step 5: Commit**

```bash
git add src/components/molecules/ActionButtons.tsx src/components/molecules/ActionButtons.test.tsx
git commit -m "feat(killers): let ActionButtons disable undo when nothing to undo"
```

---

### Task 3: `KillerCard` confirmation wiring + changelog

**Files:**
- Modify: `src/components/organisms/KillerCard.tsx:37-90`
- Modify: `src/lib/changelog.ts:3` (new first element of `ENTRIES`)
- Test: `src/components/organisms/KillerCard.test.tsx`

**Interfaces:**
- Consumes: `ConfirmDialog` and `ActionButtons.canUndoWin/canUndoLoss` from Tasks 1–2. `KillerCardProps` is unchanged (`onUndoWin(id)` / `onUndoLoss(id)` still fire only on confirm).
- Produces: nothing new for callers; `KillerGrid` and templates are untouched.

- [ ] **Step 1: Write the failing tests** appended to `KillerCard.test.tsx` (fixture `killer`: id 1, name "Trapper", wins 6, losses 4; `within(dialog)` to target the confirm button, since the page button shares the label):
  - `opens a confirmation instead of undoing a win` — click `Undo win` → `alertdialog` named `Undo last win?` containing `most recent win logged with Trapper`; `handlers.onUndoWin` not called.
  - `undoes the win only after confirming` — open, click `Undo win` inside the dialog → `onUndoWin` called once with `1`, dialog gone, `onUndoLoss` not called.
  - `opens a confirmation for a loss and confirms with onUndoLoss` — `Undo last loss?`, confirm → `onUndoLoss` called with `1`, `onUndoWin` not called.
  - `cancel keeps the match` — open, click `Cancel` → dialog gone, no undo handler called.
  - `escape keeps the match` — open, `await userEvent.keyboard("{Escape}")` → dialog gone, no handler.
  - `confirming twice fires the handler once` — click the confirm node twice with `fireEvent.click` → `toHaveBeenCalledTimes(1)`.
  - `does not open in a read-only season` — `readOnly`, click `Undo win` → no dialog, no handler.
  - `disables an undo with a zero count` — `{...killer, wins: 0}` → `Undo win` disabled, click opens nothing, `Undo loss` enabled; mirror for `losses: 0`.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/organisms/KillerCard.test.tsx`
Expected: new tests FAIL, existing ones PASS.

- [ ] **Step 3: Implement in `KillerCard.tsx`**
  - `const [pendingUndo, setPendingUndo] = React.useState<"win" | "loss" | null>(null)`.
  - Pass `onUndoWin={() => setPendingUndo("win")}`, `onUndoLoss={() => setPendingUndo("loss")}`, `canUndoWin={killer.wins > 0}`, `canUndoLoss={killer.losses > 0}` to `ActionButtons`.
  - Render `<ConfirmDialog open={pendingUndo !== null} onOpenChange={(open) => !open && setPendingUndo(null)} ...>` inside the `<article>`. Derive `title`, `description`, `confirmLabel` from `pendingUndo ?? "win"` using the copy in Global Constraints. `onConfirm` calls `onUndoWin(killer.id)` when `pendingUndo === "win"`, otherwise `onUndoLoss(killer.id)`; `ConfirmDialog` itself then closes the modal.

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/organisms/KillerCard.test.tsx`
Expected: PASS (all).

- [ ] **Step 5: Add the changelog entry** — new first element of `ENTRIES` in `src/lib/changelog.ts`: `id: "undo-confirmation"`, `feature: "Undo confirmation"`, `date: "2026-11-16"`, English `description` (undoing a win or loss now asks for confirmation first; matches from crews and streaks are not affected), `requestedBy: "Community"`.

- [ ] **Step 6: Run the full gate**

Run: `npm run test` · `npm run lint` · `npx tsc --noEmit`
Expected: all three exit 0 (this also exercises `KillerGrid`, `KillersTabTemplate` and any changelog tests).

- [ ] **Step 7: Verify in the running app** (use the `run` skill): in the dashboard click `Undo Win` on a killer with wins → modal appears, Cancel keeps the count, confirm drops it by one and closes; a killer with 0 wins has the undo disabled; a past season shows the buttons disabled.

- [ ] **Step 8: Commit**

```bash
git add src/components/organisms/KillerCard.tsx src/components/organisms/KillerCard.test.tsx src/lib/changelog.ts
git commit -m "feat(killers): confirm before undoing a win or loss"
```
