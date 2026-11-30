# Urban Water and Sanitation Service Optimization - Business Plan Studio

An independent eight-module urban water and sanitation business planning tool. The user explicitly states Option B is not related to UoF; do not reintroduce UoF prerequisites, activity gates or branding.

## Visual direction

The user wants a visually striking, modern interface with transparencies, following the supplied `attached_assets/BRAND_GUIDE_1792020370048.md` and hub symbol `attached_assets/download_1792020363915.svg`. This guide supersedes the earlier navy/cyan palette: slate navy dominates, with cyan, lime and orange accents. Keep readable data and forms, and do not imply institutional affiliation. The product name excludes “Digital Transformation”.

## Supplied real-utility case

The user requested importing the Tagbilaran TCWS plan and LGU waterworks indicator catalog. Treat TCWS as a real, preliminary source case, never as a fictional Valle Verde example. Preserve nulls, gap notes, original document references, and tariff/model cautions; imported submission states are not evidence of independent verification or approval. The original seven source documents have not been separately supplied. Catalog formulas are definitions, not a calculation engine.

**Why:** The uploaded case has a different activity structure and explicitly records missing information and unresolved financial assumptions. Do not fill those gaps with invented data or unrelated demo values.

## Run & Operate
 
- Tariff simulation methods, adapter boundaries, saved-run governance and export verification are documented in `docs/tariff-integration.md`. Test tariff arithmetic with `pnpm --filter @workspace/api-server run test:tariff`.

- Use the managed `artifacts/api-server: API Server` and `artifacts/bp-studio: web` workflows.
- Install all workspace dependencies with `pnpm install --frozen-lockfile`.
- The managed workflows supply `PORT` and `BASE_PATH`; for a standalone frontend build from the shell, use `PORT=20576 BASE_PATH=/ pnpm --filter @workspace/bp-studio run build`.
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Import setup: the connected development database was empty. Its schema was initialized using the existing Drizzle configuration, then the API loaded its built-in reference/example data. This does not restore records from the original project's database.
- The imported `OPEN_ACCESS=true` setting remains enabled for testing. Visitors have Test Admin access; do not enter confidential data. Before real use, disable open access and designate an authenticated initial administrator as described below.
- Logo uploads require App Storage configuration (`PRIVATE_OBJECT_DIR` and `PUBLIC_OBJECT_SEARCH_PATHS`), which was not present during import setup. Dashboard/API startup does not require those settings.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/bp-studio`: web frontend.
- `artifacts/api-server/src/routes`: authentication, portfolio, people, requests, and protected logos.
- `lib/db/src/schema`: auth and Studio tables.
- `lib/api-spec/openapi.yaml`: API contract; regenerate clients after changes.
- The uploaded technical specification is preserved under `.local/conversation-workspace/files/attached_assets/`.

## Architecture decisions

- Never grant administration to the first public visitor. A project owner must designate the initial authenticated account with `INITIAL_ADMIN_REPLIT_ID`, or explicitly authorize a database role assignment after that person signs in. This avoids a first-visitor privilege takeover.
- Temporary exception: explicit `OPEN_ACCESS=true` bypasses authentication/authorization as Test Admin. The session cookie selects UI role only, not API restrictions. Missing/false flags retain normal security. Test Admin has no persisted administrative grant. Do not publish with this flag unless public write access is intentional.
- Reference data can be seeded, but utility and user records must never be fabricated.
- Existing workspace runtime versions were retained rather than downgrading the supplied toolchain.
- Invitations link to an identity only when its provider-verified email matches. A session is not, by itself, authorization to see the portfolio.

## Product

- Initial foundation: role-scoped registry, create/edit/archive utilities, user provisioning, TTL requests and decisions, team membership, saved views, CSV export, notifications, audit history, protected logo uploads.
- Creating a utility initializes eight independent modules, with no sequencing locks. Save, submit for review, approve, return and reopen are role-scoped and use optimistic concurrency.
- Dashboard and module workflow progress uses milestones: not started 0%, in progress 50%, ready for review 75%, approved 100%, averaged over eight modules. This is not data completeness. Approval counts remain separate; stored approval progress and source approvals are not changed.
- Role-specific onboarding separates global administration from TTL authoring. The supplied Option B library has 21 topics; admins may edit guidance, TTLs read it.
- Supplied Option B Valle Verde is fictional; Tagbilaran is real preliminary source data. Source imports initialize once and never reset edits.
- Conversion preserves immutable full legacy plan snapshots and original activity records. Supplied cases load the new Option B files; other authored content is carried forward in related modules for review. No old approval carries forward.
- Admins can permanently delete a utility after typing its exact name. This also removes all its plans and legacy copies; the dialog advises downloading them first or archiving instead. Accounts and audit history remain. Explicitly deleted supplied examples must not be automatically reseeded.
- M1 is now the practical utility baseline, using only the uploaded Indicadores_TCWS_2024 workbook indicator/variable definitions and level thresholds. TCWS uses 6,461 connections for 2024; 6,084 is a different-year count, not its replacement. Other utilities start blank rather than borrowing the example's numbers. Preserve workbook approximations and missing values; HR costs has no level bands. Percentages such as operating-cost coverage may legitimately exceed 100%. Old M1 payloads are retained in export context, not shown as active data.
- TCWS M2 uses the supplied strategic framework workbook: vision, mission, seven values and five objectives. Missing owners, achievability assessments and deadlines must remain blank until the user supplies them. Prior M2 content is preserved; repeat startup must never reset edits. Keep guidance/examples available separately, without source/meeting/provenance clutter in authoring screens.
- M2 Values belongs at the end, after objectives. TCWS M3 is an editable assessment with messages, priorities, areas and SWOT, replacing the raw asset/monthly/demographic forms. Use assessment content without its Source column. Its authored judgments do not automatically change with M1; flag inconsistencies rather than invent reconciliations.
- Financial projections remain supplied values, not recalculated forecasts. The temporary what-if simulator is separate from the three fixed Conservative/Base/Ambitious scenario definitions and must never silently overwrite them. The printable plan is an A4 report; PPT remains registry-only.
- The latest TCWS Data Review and Business Plan addendum override earlier preliminary figures. Collections are not billings; do not calculate a 100% collection ratio from identical collection/revenue proxies. Keep partial-year data separate from annual trends, and show missing assumptions instead of inventing scenario forecasts.
- Email delivery is not configured; invitation UI provides an app link and clearly says no email was sent. Decisions notify in-app.
- Country reference currently includes 217 economies from World Bank Data360 WDI metadata. That response does not supply region mappings or national currencies: region is explicitly Unclassified and USD is the business-plan default, not an assertion about national currency. Complete ISO coverage and authoritative region mappings remain outstanding.

## User preferences

The working interface is a standalone platform for applying the methodology across utilities, not a workbook viewer. Remove repeated source-filename/methodology footnotes from indicator cards and editing sections; use platform terminology while retaining meaningful data-quality caveats.

All platform and deliverable text must be English, including workbook-derived headings, units, level labels, formulas and supplied notes. The user repeated this after Spanish workbook text remained visible. Keep original source files unchanged and preserve numeric values.

El usuario hará las pruebas con Tagbilaran City Waterworks System, porque es la utility con la que tiene datos. Primero ajustar esta utility; después de validar los ajustes, adaptar los ejemplos acordadamente.

**Why:** El usuario indicó este orden de trabajo. No sustituir su caso de prueba por ejemplos ficticios ni sobrescribir sus datos durante verificaciones automáticas.

Use the supplied Option B datasets and brand guide, not the earlier institutional workflow. The user expects populated examples and a usable step-by-step authoring tool, not a blank registry with read-only names.

The user wants two clear perspectives: the global team manages the tool; the TTL is the primary user who develops and populates plans. Explanatory popups should include practical recommendations and examples from different sectors. Keep instructional illustrations separate from entered utility data.

Apply approved Tagbilaran editor/report improvements to the supplied example utilities too, using each example's own data. Never populate user-created utilities with example values. Numeric maturity scores have no supplied mapping to qualitative assessment statuses; retain them as numeric evidence, not invented judgments.

## Gotchas

- Open-mode creation, plan navigation, unchanged detail saving, and draft PPTX download have been verified in a fresh browser. Normal-mode protection has API regression coverage; real signed-in role journeys still need browser verification.
- Run `pnpm --filter @workspace/api-server test:access` to verify open, closed, unset, invalid flag values and forged role-cookie handling.
- Run `pnpm --filter @workspace/scripts exec tsx --test ../artifacts/api-server/src/modules.test.ts` for module progress, empty drafts and repeat-safe migration. The old workflow tests concern the archived system only.
- Reference-data initialization inserts definitions only, never startup DDL.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

## Training workbook

- `tools/training-workbook/build_training_workbook.py` generates the blank branded Excel training workbook (`deliverables/Business_Plan_Studio_Training_Workbook.xlsx`) mirroring M1–M8. It needs openpyxl and Pillow (install to a temp target, e.g. `uv pip install --target /tmp/pylib openpyxl pillow`, then run with `PYTHONPATH=/tmp/pylib`). M1 definitions come from `baseline-definitions.json`, an export of `lib/baseline`; regenerate it if the baseline indicators change. Keep the workbook blank: no example or utility data.
