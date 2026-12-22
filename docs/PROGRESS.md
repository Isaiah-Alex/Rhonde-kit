# Progress

> **Read when:** at the start and end of every session.
> **Related:** [roadmap.md](roadmap.md), [workflow.md](workflow.md)

Current phase: **1**
Next: **I-2**, the isolated Lucide Desktop spike. B-4 remains first in the earlier follow-up queue. [B-1a Desktop checks](../tests/manual/create-recovery.md) and the [Phase 1 checklist](../tests/manual/phase-1.md) remain unverified.

Status values: `todo`, `doing`, `done`, `blocked`, `unverified`.

| ID | Phase | Task | Status | Notes |
| --- | --- | --- | --- | --- |
| T0.1 | 0 | Create workspace: root package.json, tsconfig.base.json, eslint, vitest, .nvmrc, package folders | done | Pinned dependencies and clean npm install verified |
| T0.2 | 0 | Add scripts: build, check-boundaries, gen-schema (stubs) | done | Build and boundary checks pass. Schema command reports the Phase 1 dependency |
| T0.3 | 0 | Create neutral sample plans in `tests/fixtures/plans/` from `docs/capabilities.md` | done | JSON and intended failure conditions checked. Schema and rendering checks are pending |
| T0.4 | 0 | manifest.json and hello-world plugin with Svelte UI loading in Figma | done | User confirmed the plugin launched and displayed the greeting in dark mode. [Desktop checklist](../tests/manual/hello-world.md) |
| T0.5a | 0 | Build and verify the provider connection harness | done | Three isolated builds, mock request tests, terminal preflights and documentation results recorded |
| T0.5b | 0 | Run an authenticated provider request in the Figma iframe | done | OpenRouter `openrouter/free` returned HTTP 200 in Figma Desktop. Gemini and Anthropic have preflight results only. [Provider checklist](../tests/manual/provider-spike.md) |
| T0.6 | 0 | Record results and choices in DECISIONS.md | done | Tooling, manifest and provider decisions recorded alongside the [connection results](providers.md#phase-0-results) |
| T1.1 | 1 | core: Result, AppError, message types | done | Runtime message checks and request ID tests pass |
| T1.2 | 1 | core: plan schema v1, JSON Schema export and semantic validation | done | Fixtures, invalid references, layouts, limits and schema generation checked |
| T1.3 | 1 | core: extract-json + messy reply fixtures | done | Fenced, truncated and ambiguous replies tested |
| T1.4 | 1 | core: context trimming and prompt builder (existing mode) | done | Prompt v2 explains Auto Layout coordinates and sizing, includes a validated example and gives field-specific repair instructions |
| T1.5 | 1 | plugin: inspect selection and design system | unverified | Selected layers returned JSON for all four Status card layers in Desktop. Current page and Design system scopes remain unverified |
| T1.6 | 1 | plugin: render frame, text, rectangle, ellipse | unverified | Confirm native layers and Auto Layout in a blank draft |
| T1.7 | 1 | plugin: reuse existing components and copy layers | unverified | Confirm existing-resource fixture in a seeded draft |
| T1.8 | 1 | plugin: run log and rollback | unverified | Automated partial-failure cleanup passes. Confirm log export and reviewed undo in Desktop |
| T1.9 | 1 | ui: Create, Preview, Inspect screens with copy and paste flow | unverified | Desktop panel launch confirmed. The bridge accepts replies from the top-level Figma editor. Prompt v2 and actionable validation errors are covered by automated tests. The DeepSeek round trip remains unverified |

### Approved frame and icon sessions

| ID | Phase | Task | Status | Notes |
| --- | --- | --- | --- | --- |
| I-1 | 1 | Transparent defaults for all new frames | unverified | Omitted fills reproduced and fixed. Verify [Desktop step 9](../tests/manual/phase-1.md) |
| I-2 | 1 | Isolated Lucide import spike and catalogue | todo | Pin lucide-static 1.94.0, ship ISC and MIT notices, measure bundles, test full catalogue launch, live strokes, sizing, overrides and variable binding. Stop for Desktop results before I-3 |
| I-3 | 1 | Add strict ICON and BRAND nodes to v1 | blocked | Await I-2 results. Canonical names, aliases, suggestions and fixtures. Guard unsupported rendering until ready |
| I-4 | 1 | Preflight and Preview | todo | Resolve colors, file components, brand placeholders and expanded layer limits before approval |
| I-5 | 1 | Lucide renderer | todo | One master per canonical icon in a same-page tray, connected instances, transparent wrappers, live strokes and fixed resolved colors |
| I-6 | 1 | Brand assets and safe undo | todo | Prefer unique existing components. List neutral placeholders in Preview and results. Protect externally reused masters |
| I-7 | 1 | Prompt rules and Desktop checklist | todo | Prefer catalogue components, trim about 200 icon names to budget, prohibit SVG, brand lookalikes and unrelated example screens |

### Approved Phase 1 follow-up order

| ID | Phase | Task | Status | Notes |
| --- | --- | --- | --- | --- |
| B-1a | 1 | Guard stale results and add private diagnostics | unverified | Delayed clipboard overwrite fixed. Desktop reported MISSING_FONT during prepare. One banner now lists all identifiable missing families and styles together. The reported freeze still needs [Desktop evidence](../tests/manual/create-recovery.md) |
| B-4 | 1 | Fenced JSON contracts, extraction and continuation | todo | First schema-valid block, then largest parseable object for feedback. Repair only trailing commas and smart quote delimiters. Test that punctuation inside strings never changes. Defer attachments |
| B-3 | 1 | Designer persona and checklist | todo | Optional short notes, prompt version and three comparison briefs |
| B-2a | 1 | Font matching and additive TEXT schema | todo | Equivalent name retry implemented (Desktop unverified). Remaining work includes category and style ranking, optional fontCategory and approved replacements |
| B-2b | 1 | Font catalogue and preflight | todo | Collect all uses and report missing fonts. Protect existing text during inspection and edits |
| B-2c | 1 | Approve font replacements in Preview | todo | Explicit style detachment approval, replacement history, no silent substitutions |
| B-2d | 1 | Font-aware prompt and refresh checks | todo | Trim the family list and verify Check again in Desktop |
| B-1b | 1 | Consider an explicit Create state machine only if still needed | blocked | Await user evidence or a test proving that scattered state causes the failure |
