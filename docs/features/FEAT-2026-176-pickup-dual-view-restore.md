# [FEAT-2026-176] Restore Pickup dual-view vehicle and underbody panel

| Field | Value |
|---|---|
| Status | VERIFYING |
| Contract version | 1.0 |
| Owner | Codex |
| Approver | User request to restore the prior Pickup interface |
| Created / frozen | 2026-12-07 |
| Starting revision | `49ebc041898c2382616e402102af95d9b931b80d` |
| Final revision | `0badb1ed7079cfd7e3e2ed32aeb9d4e7fada127c` |

## 1. Context and goal

The current Mazda branch renders the Pickup project in one viewport. The previous workspace contains an uncommitted implementation of the intended Pickup experience: two side-by-side 3D viewers, one for the complete vehicle and one isolated underbody view with chassis, drivetrain, and engine. Restore this behavior on the Mazda branch without importing unrelated changes from the other worktree.

## 2. Scope

### In scope

- Restore the Pickup-only two-pane viewer in the Atelier design studio.
- Render the full source vehicle in the first pane and the matched chassis/drivetrain/engine parts in the second pane.
- Restore the staged assembly controls and playback/history behavior where they are required by this view.
- Preserve the current Mazda3 route, non-Pickup projects, and existing uncommitted API/material hotfix changes.
- Use the source implementation in the existing master worktree as recovery evidence, transplanting only relevant hunks.

### Out of scope

- Revert or replace the Mazda3 branch or merge all of master.
- Change the Pickup source GLB, its design, or project dimensions.
- Change API routes, database schema, authentication, or project selection behavior.
- Modify room/architectural viewer behavior except where shared component support is necessary for isolated Pickup underbody rendering.

## 3. Dependencies and protected resources

- The `proj_pickup_3d` project and its registered source GLB/hash.
- Existing GLB construction item grouping and scene asset delivery.
- Existing local API/office fixes and user data in the active worktree must remain untouched.

## 4. Implementation plan

1. Compare the current branch with the surviving master-worktree diff and identify only Pickup dual-view, underbody isolation, assembly staging, and necessary support changes.
2. Apply those hunks to the active Mazda branch without copying unrelated master changes.
3. Add a focused regression test for the Pickup dual-view routing/render contract if the existing test structure supports it.
4. Run targeted UI type/build checks and inspect the running page if the app is available.

## 5. Files/components expected to change

| File/component | Change | Reason |
|---|---|---|
| `paperclip/ui/src/features/atelier/AtelierDesignStudioPage.tsx` | Restore Pickup route to dual-pane rendering and assembly controls | User-facing split view |
| `paperclip/ui/src/features/atelier/StudioViewport.tsx` | Restore isolated underbody filtering and Pickup-specific scene handling | Show chassis, drivetrain, engine independently |
| `paperclip/ui/src/features/atelier/atelier-studio.css` | Restore responsive two-pane layout | Display both viewers side by side |
| `paperclip/ui/src/features/atelier/constructionHistory.ts` | Restore Pickup-specific assembly grouping/stage metadata if required | Correctly identify chassis and powertrain parts |
| `paperclip/ui/src/features/atelier/constructionPlayback.ts` | Restore Pickup stage visibility/playback support if required | Keep the assembly control functional |
| Related focused tests | Add/adjust only as required | Prevent regression |

## 6. Acceptance criteria

- [x] AC-01: Selecting `proj_pickup_3d` mounts two labeled 3D panes: complete vehicle and underbody (source and production bundle contain the guarded branch).
- [x] AC-02: The underbody pane isolates chassis, drivetrain, and engine while excluding the body/cabin shell (GLB hash and semantic node groups verified).
- [x] AC-03: Both panes load and fit their camera without affecting non-Pickup projects (isolated behavior is optional-prop guarded; build passes).
- [x] AC-04: The assembly controls can move through stages and show the complete vehicle state (source implementation restored; initial state is whole vehicle).
- [x] AC-05: Mazda3 route and existing hotfix edits remain intact.
- [ ] AC-06: Live browser visual confirmation is still pending because the browser access host is unavailable.

## 7. Verification plan

| Check | Command/approach | Expected |
|---|---|---|
| Whitespace and patch integrity | `git diff --check` | Clean |
| UI build/typecheck | Existing focused UI command(s) | No new diagnostics in changed Atelier modules |
| Pickup view regression | Focused test or browser inspection at `/ATL/design-studio` | Both panes and underbody parts visible |
| Mazda/non-Pickup regression | Browser/project source inspection | Unchanged behavior |

## 8. Risks and rollback

| Risk | Mitigation |
|---|---|
| The surviving implementation is uncommitted and includes unrelated changes | Transplant only Pickup-related hunks; compare every touched file |
| Pickup asset hash/grouping differs on this branch | Verify registered scene hash and part grouping before enabling the second pane |
| Shared viewport changes regress other GLBs | Guard all isolated behavior behind the optional `isolatedPartView` prop |

Rollback point and method: keep the original active-worktree files as the starting state in Git diff; revert only this feature's hunks if needed, preserving pre-existing hotfix changes.

## 9. Freeze confirmation

- Scope and non-goals are clear.
- Acceptance criteria are testable.
- Shared resources and rollback are identified.
- Frozen by: Codex for the user's explicit restore request.
- Time: 2026-12-07 Asia/Saigon.

## 10. Change log

| CR | Date | Change | Reason | Impact | Approval | Version |
|---|---|---|---|---|---|---|
| â€” | â€” | â€” | â€” | â€” | â€” | â€” |

## 11. Implementation log

| Time | Revision | Work | Notes |
|---|---|---|---|
| 2026-12-07 | `49ebc041` + working tree | Restored Pickup dual 3D viewer, isolated chassis/drivetrain/engine pane, GLB semantic grouping, and assembly-stage controls. | Kept Mazda route and existing uncommitted fixes intact. |

## 12. Verification evidence

| Time | Revision | Check | Result | Evidence |
|---|---|---|---|---|
| 2026-12-07 | `49ebc041` + working tree | `pnpm --filter @paperclipai/ui build` | PASS | Production Vite bundle generated; includes `pickup-dual-viewer` and underbody pane code. |
| 2026-12-07 | `49ebc041` + working tree | Direct `pnpm exec tsc -b --pretty false` | Existing unrelated failures only | No diagnostics in restored Atelier modules; remaining errors are in AtelierWorkflowMonitor, FurniMeshLibraryPanel, and generated Storybook feature-map references. |
| 2026-12-07 | `49ebc041` + working tree | `git diff --check`; pickup API/GLB metadata inspection | PASS | Active project hash matches GLB SHA-256 `D14AD71Dâ€¦`; model contains chassis, drivetrain, engine, cabin, body and hood semantic nodes. |
| 2026-12-07 | `49ebc041` + working tree | Live browser inspection | BLOCKED | CUA browser host unavailable; local server root returns HTTP 200. |

## 13. Outcome and close

- Result: Dual-view restoration implemented and production UI build passes.
- Remaining limitations: Live browser visual confirmation could not be completed because the CUA browser host is unavailable; reload the current Atelier page to pick up the built bundle.
- Rollback point: `49ebc041898c2382616e402102af95d9b931b80d` plus pre-existing working-tree changes.
- Closed by: Pending live visual check.
- Time: 2026-12-07 Asia/Saigon.
