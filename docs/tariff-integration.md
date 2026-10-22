# Tariff simulation integration

## Calculation boundary

The cash-recovery engine is independent of the application framework and database. All ratios are proportions (0–1); the UI displays percentages. Annual OPEX is either the complete nominal total or fixed plus volume-driven costs, never both. Annual totals receive no second inflation adjustment.

Cash requirement includes OPEX, investment expenditure less explicit grants/loan draws/equity, debt service, and changes in required reserves. Depreciation is informational. Each investment tranche has its own equal-principal repayment cohort, with interest-only grace. Commissioning is separate from spending. Past investments are not new forecast CAPEX.

NRW holds billable demand fixed, including when supply-constrained: only eligible avoided production costs are credited. O&M savings apply sequentially to the remaining eligible costs. Standalone effects are diagnostic and cannot be summed. Unknown investments are null; an empty project list is an explicit no-investment confirmation.

## Source mappings and limits

- M1 historical values, quality notes and periods remain visible as evidence, not automatically extrapolated into forecasts.
- M5 `business_plan.opex_php` feeds Base annual total OPEX without escalation. Untagged supplied Improvement data belongs to Base only.
- Explicit scenario blocks take precedence. Fictional annual demand/collection assumptions retain their own units (annual consumption divided by 12); water/sewer P&L requires cash-cost allocation rather than assuming accounting totals equal water-only cash OPEX.
- M4 action CAPEX is compared year by year with M5 totals. Neither total is automatically added to the other. Projects, funding, commissioning and eligible cost shares require explicit reconciliation; detailed tranches are edited in the investment JSON editor.
- M6 residential marginal blocks retain the minimum charge. Proposed initial-period blocks do not imply later-period applicability. Income-based affordability is unavailable without compatible monthly household income.
- Original Tagbilaran workbook primitive inputs are preserved separately; its combined-provider denominator is never used as utility sales. Its ten computed reference rates are regression tested against independent expected values.

## Persistence and governance

Preview calculations have no database writes. Server-side runs recompute the same engine from saved inputs and preserve immutable results, inputs, source snapshot, engine version and hashes. Scenario settings remain independent. Run selection is a reviewer action recorded in the audit log. Changes in relevant sources or settings make prior runs stale without mutating them. M6/M8 review locks restrict changes; source edits must be saved and reconciled before resubmission.

PDF/DOCX/PPTX exports load the explicitly selected run for their scenario. Missing selection after tariff settings exist, stale selection or scenario mismatch blocks export. Legacy plans without simulator settings can still export with an explicit no-selected-simulation caveat. Existing generated files remain immutable.

Word and PDF include detailed annual tables and evidence in an annex. The executive PowerPoint displays the tariff chart and keeps the full annual reconciliation and provenance in the tariff slide's speaker notes, preserving the existing slide-count limit.

## Checks

- `pnpm --filter @workspace/api-server run test:tariff`
- `pnpm --filter @workspace/scripts exec tsx --test ../artifacts/api-server/src/tariff-output.test.ts`
- `pnpm --filter @workspace/api-server run test:access`
- `PORT=20576 BASE_PATH=/ pnpm run build`

The existing modules migration test requires historical legacy snapshots; a fresh imported database has none. Its non-empty historical fixture assertion fails even when the before/after immutable-data comparisons pass. Do not manufacture legacy user records to satisfy that test.

## Out of scope

No regulatory certification, customer-class distribution optimization, or fixed-production/additional-sales NRW mode. Open testing mode is not production access control. Confirm source assumptions and disable open testing before handling confidential data.
