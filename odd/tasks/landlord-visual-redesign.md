# Landlord visual redesign — filtered plan (Batch A first)
Source critique: .impeccable/critique/2026-12-11T19-01-49Z__resources-js-pages-landlord-admin-panel-tsx.md (16/40 claimed; verified range 20-24/40).
Decisions: complete by batches, full Spanish landlord UI (phased), own-identity redesign via light DESIGN tokens, Panel = attention queue first. Batch B and deferred items follow Batch A.

## Specs
- S1: "quiero que mejores el aspecto visual de la app a nivel de landlord... usa la skill impeccable y ego browser para que hagas tu propuesta de mejora a nivel visual, necesito que la app sea mas agradable a la vista y visualmente consistente y con buenas practicas a nivel de frontend"
- S2: "antes de avanzar, quiero que evalues este plan propuesto, y verifiques o filtres lo que es hallazgo real, lo que es exageraciony lo que si se deberia mejorar en base a evidencia real y no a suposiciones, a la vez que disciernes lo que es de valor y lo que es ruido."
- S3: "estoy de acuerdo" (to the filtered plan, Batch A first, instead of the original T0-T3 proposal)

## Tasks
- T1 [S1,S2,S3] F2+F1-lite confirm dialogs (plan assign; regex_ config diff) — inline — commit: 7b74be6
- T2 [S1,S2,S3] F25+F32 filter bugs (all sentinel omitted; bank codes from enum/prop) + regression tests — inline — commit: 7b74be6
- T3 [S1,S2,S3] F19+F15+F16 a11y (device token copy control; aria-labels; focus ring >=3:1 light+dark, drop /50) — inline — commit: 7b74be6
- T4 [S1,S2,S3] F4+F5 single flash contract + pending/onError on 3 mutations — inline — commit: 7b74be6
- T5 [S1,S2,S3] F10+F11+F13 compose preview order/hints/zero guard + alerts clear filters — inline — commit: 7b74be6
- T6 [S1,S2,S3] Verification: pint, build, focused tests, browser-test impact check — inline — commit: 7b74be6
- T7 [S1] Batch B phased (sidebar single-source, Panel links, ES by mixed pages + test updates, F33/F18/F26-lite) — deferred until Batch A verified — commit: none yet
- T8 [S2] Deferred with triggers / dropped (F12 bulk >30 tenants, F1 harness after regex incident, F24 needs backend match, F22/F28/F31 dropped) — none — commit: none

## Log
- L1: "quiero que mejores el aspecto visual de la app a nivel de landlord... usa la skill impeccable y ego browser para que hagas tu propuesta de mejora a nivel visual, necesito que la app sea mas agradable a la vista y visualmente consistente y con buenas practicas a nivel de frontend"
- L2: Questionnaire decisions: alcance="Completo por tandas (T1+T2+T3)", idioma="Español completo", dirección="Rediseño con identidad propia", panel custom="antes tienes que explicarme cada opcion propuesta para saber que opcion me conviene decidir" -> after explanation chose "Cola de atención primero".
- L3: "antes de avanzar, quiero que evalues este plan propuesto, y verifiques o filtres lo que es hallazgo real, lo que es exageraciony lo que si se deberia mejorar en base a evidencia real y no a suposiciones, a la vez que disciernes lo que es de valor y lo que es ruido."
- L4: Two-evaluator verification verdict ACCEPT WITH CHANGES: 19 real / 13 exaggerated / 2 noise (F3, F31); no P0 survives; Must = F2, F19, F25, F32. User: "estoy de acuerdo" to filtered plan, Batch A first. .ai/rules does not exist in this repo; continued without it per project instructions.
- L5: Batch A (T1-T5) implemented by delegated writer mxjf24yk-6-spiv, no commit. Parent verification: Reconciliation tests 20/248 + SystemConfig filter 30/80 passed; ego-browser real toast success on system-config save (same-value, screenshot in temp landlord-audit-b/flash-toast.png); diff 22 files +443/-186; RDD assess = medium, plan writerSelfVerification, no independent verifier, native outcome unknown (candidate null: untracked ODD doc needs declaration). Pending user review/commit decision; Batch B (T7) not started.
- L6: User chose "Primero cerrar Batch A"; Batch A committed as 7b74be6 on main (ahead of origin/main by 1, not pushed). Batch B slice 1 (real sidebar + Panel attention queue, single nav source, no new backend) starts next.
- L7: Batch B slice 1 implemented (lib/admin-nav.ts single source; grouped landlord sidebar; Panel Necesita atención section above destinations, existing polling counts only). Parent ego verification caught and fixed: clear line now requires unreadAlerts===0, cryptic n/⚠ glyph badges removed (F30), attention links ring without /50. Build+types pass; ego recheck: clearPresent=false, glyph=false. Uncommitted pending user choice.
- L8: User chose "Commitea y sigue con ES"; Batch B slice 1 committed as 1f1df08 on main (ahead 2, not pushed). ES phase slice 2 starts: admin-nav/Panel, tenants, plans, alerts labels, device status labels + browser test updates in the same change.
- L9: ES slice 2 implemented inline by parent after two writer provider_unavailable failures (no partial edits). Display-only ES (Inquilinos/Planes/Activos/Editar-Ver, severity and device status labels) + browser test updates incl. Batch A confirm click. Parent verification: types:check pass, build pass, ego ES rendered (Panel del landlord, Inquilinos/Crear inquilino/activo). Two syntax slips in first pass (double commas, extra brace) caught by types/build and fixed. Remaining ES: subscriptions/resources/orders/sales/compose pages (later slices).
- L10: Native RDD review closed approved for target sha256:923352d6... (lineage review-5254c25069859b64, tier medium, authority burned). 11 advisory non-blocking findings (flash priority/repeat suppression, unproved flash/regex-gate/all-path tests, duplicated STATUS_LABELS, mixed nav hrefs, Back label, alerts clear blank) recorded as later work; forecasts relayed in session report.
- L11: Advisory flash cluster addressed per user choice ("Flash + tests primero"): middleware now emits flash.toasts[] (error, warning, success, each with per-response UUID id, landlord-only) instead of single priority toast; listener dedupes by id so identical repeat actions toast again (ego-verified: two identical saves produced two toasts; navigate/start reset did not work for same-page submits). New FlashToastShareTest (3 tests: all-three order, single, non-landlord suppression) RED->GREEN.
