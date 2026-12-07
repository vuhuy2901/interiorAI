# [FEAT-2026-036] ATELIER material library and office API hotfix

| Field | Value |
|---|---|
| Status | CLOSED |
| Contract version | 1.4 |
| Owner | Codex |
| Approver | User request: fix API errors |
| Created / frozen | 2026-12-07 |
| Starting revision | `49ebc041898c2382616e402102af95d9b931b80d` |
| Final revision | Working tree based on starting revision (not committed) |

## Context and goal

The Mazda branch interior studio reported that the PBR/asset library did not respond, and the company simulation had an API error. Reproduction showed `GET /api/v1/pbr-materials` returned 404, `GET /api/v1/assets/library` returned 500 (`NameError: list_registered_assets is not defined`), and the simulation render collection returned 404. Restore those API routes while preserving the existing company simulation behavior and local sign-in configuration.

## Scope

- Add `GET /api/v1/pbr-materials`, returning the existing PBR material registry.
- Import the existing asset registry function used by `/api/v1/assets/library`.
- Mount the existing Codex render router for `/api/v1/projects/{project_id}/renders`.
- Verify the company and Atelier office endpoints used by the simulation UI.
- No changes to project geometry, design data/schema, authorization, or company-simulation behavior. The existing asset-scoped construction-history route may initialize its own history ledger when the viewer loads, as the UI already expects.
- Restore the existing 3D viewport path so the imported GLB visibly renders and reports the actual mesh count; retain the current camera/view controls.
- Mount the existing project-scoped construction-history API so the viewer's history panel can load/save its GLB-scoped state.
- Audit every visible project in the studio and repair any project-specific load/render blocker using the same GLB/SceneGraph viewer contracts.

## Implementation

Changed `apps/api/app/main.py`: imported `ASSET_ROOT` (fixing the whole-scene file 500), `list_registered_assets`, `list_materials`, the existing Codex render router, and the construction-history router; mounted the routers; added the missing PBR materials endpoint. Updated `StudioViewport.tsx`, `AtelierDesignStudioPage.tsx`, and `ObjectInspector.tsx` to show mesh/material/texture counts from the loaded GLB rather than stale zero-valued metadata. No schema migration was required.

## Acceptance criteria

- [x] AC-01: PBR endpoint returns HTTP 200 and a JSON materials collection.
- [x] AC-02: Asset library endpoint returns HTTP 200 and a JSON assets collection.
- [x] AC-03: Company, company project/agent/issue, and Atelier office endpoints return HTTP 200 with JSON.
- [x] AC-04: Project render collection endpoint returns HTTP 200 with JSON.
- [x] AC-05: Studio and Mazda route load over the local app; after browser refresh the PBR/asset error should be cleared.
- [x] AC-06: The selected GLB scene loads in the 3D viewport, reports nonzero meshes, and the existing orbit/top/fit controls remain usable.
- [x] AC-07: Construction history GET and POST endpoints used by the viewer return successful responses for the active GLB asset.
- [x] AC-08: All active projects were audited against the project API and asset registry; all three SceneGraph projects are valid and all seven source GLBs are reachable, with no remaining missing-file blocker.

## Change log

| CR | Date | Change | Reason | Impact | Approval | Version |
|---|---|---|---|---|---|---|
| CR-001 | 2026-12-07 | Included mounting the existing Codex render router and verifying the simulation render API | User reported a company-simulation API error | One existing backend router mounted; no behavior/data schema change | Included in user's API-fix request | 1.1 |
| CR-002 | 2026-12-07 | Diagnose and repair the blank 3D viewport / GLB scene load | User reports the 3D space still cannot open; screenshot shows gray viewport and 0 meshes | Extend into GLB viewer loading/render path; preserve scene contents and existing controls | User's follow-up bug-fix request | 1.2 |
| CR-003 | 2026-12-07 | Correct loaded mesh count and restore the existing construction-history routes | Browser inspection after CR-002 showed the model visible but metadata still said 0 meshes and history GET returned 404 | Add runtime mesh-count display and mount the existing history router | Same user request to make the 3D space work | 1.3 |
| CR-004 | 2026-12-07 | Audit and repair 3D load failures across the studio project chooser | User reports some projects still do not open in 3D | Extend verification to every active project and address project-specific data/load/camera issues | User's follow-up request | 1.4 |

## Verification evidence

Checked against the restarted branch app at `http://127.0.0.1:3100` on 2026-12-07:

| Endpoint | Result |
|---|---|
| `GET /api/v1/pbr-materials` | 200; JSON response |
| `GET /api/v1/assets/library` | 200; JSON response |
| `GET /api/companies` | 200; active company returned |
| `GET /api/companies/{companyId}/projects` | 200 |
| `GET /api/companies/{companyId}/agents` | 200 |
| `GET /api/companies/{companyId}/issues?limit=50` | 200 |
| `GET /api/atelier/office-agents?project_id=proj_pickup_3d` | 200 |
| `GET /api/atelier/office-status?project_id=proj_pickup_3d` | 200 |
| `GET /api/v1/projects?include_fixtures=false&include_hidden=true` | 200 |
| `GET /api/v1/projects/proj_pickup_3d/renders` | 200; JSON response |
| `GET /api/v1/scene-assets/the_interior_14_spacious/file` | 200; 13,386,176 bytes; `model/gltf-binary` |
| `GET /api/v1/projects/proj_the_interior_14/construction-history` | 200; initialized scene history returned |
| `GET /` and `/design-studio/mazda3` | 200 |
| `GET /api/health` | 200 |

Browser verification at `http://localhost:3100/ATL/design-studio` after reload: `Pickup 3D`, `Modern Bedroom`, `Cozy Modern Bedroom`, and `The Interior 14` rendered visibly. The Interior 14 Inspector reports 77 meshes, 22 materials, and 23 textures; construction history loads 31 items without a 404. Pickup reports 579 meshes / 60 materials / 12 textures; Cozy reports 9 / 9 / 10. Orbit/top/fit controls are present. Large GLBs briefly show the loading state before rendering; this is expected while the file is being parsed. The existing local-trusted session remained signed in.

All 10 active chooser entries were audited against the project API. The three SceneGraph projects reported valid geometry (Japandi Studio, 107m? floor plan, and residential floor plan). The seven GLB projects returned HTTP 206 for ranged file reads after restoring the three missing source directories from the original workspace. Their source SHA-256 values matched the hashes stored in project metadata:

| Project | Source / check |
|---|---|
| Modern Bedroom | `modern_bedroom_source` ? restored, hash matches |
| Japandi Studio | Pascal SceneGraph ? 1 room / 4 walls / 4 furniture |
| Pickup 3D | `pickup_undercarriage_cabin_dark_v4` ? restored, hash matches |
| The Interior 14 | `the_interior_14_spacious` ? HTTP 206, hash matches |
| Modern Apartment | `modern_apartment_source` ? HTTP 206, hash matches |
| 107m? floor plan | Pascal SceneGraph ? 6 rooms / 11 walls |
| Residential floor plan | Pascal SceneGraph ? 5 rooms / 8 walls |
| Modern Apartment sample | `modern_apartment_source` ? HTTP 206, hash matches |
| Small Apartment | `small_apartment_morning_source` ? HTTP 206, hash matches |
| Cozy Modern Bedroom | `cozy_modern_bedroom_source` ? restored, hash matches |

The project-level asset directories were missing in this branch, which caused the original 404s. They were restored locally from `C:\QLDAPM-final\interiorAI\data\assets\scenes`; the three GLB directories are intentionally local ignored assets and are not committed by this change.

UI typecheck limitation: `pnpm --filter @paperclipai/ui typecheck` stopped in the pre-typecheck Storybook catalog validation because seven repository references to missing `.agents/skills/*` paths are broken. Running the TypeScript build directly reported pre-existing errors in `AtelierWorkflowMonitor.tsx`, `FurniMeshLibraryPanel.tsx`, and Storybook generated feature-map imports; no diagnostics referenced the changed Atelier files. Python `py_compile` passed for `apps/api/app/main.py`.

## Rollback

Revert the scoped backend and UI changes and restart the branch app. No schema migration is involved; initialized asset-scoped construction-history records may remain and are ignored if the route is reverted.

## Outcome

- Result: API and viewport hotfix implemented; all 10 active projects audited, and all seven GLB source files are reachable.
- Remaining action: none for this contract.
- Rollback point: `49ebc041898c2382616e402102af95d9b931b80d`.
- Frozen by: Codex for the user's follow-up request, 2026-12-07.
