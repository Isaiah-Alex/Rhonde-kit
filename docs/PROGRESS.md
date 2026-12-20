# Progress

> **Read when:** at the start and end of every session.
> **Related:** [roadmap.md](roadmap.md), [workflow.md](workflow.md)

Current phase: **0 complete**
Next: **T1.1 shared types and message contracts**, once Phase 1 is approved.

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
| T1.1 | 1 | core: Result, AppError, message types | todo | |
| T1.2 | 1 | core: plan schema v1 (nodes, layout, visuals) as Zod + validation + tests | todo | See capabilities.md |
| T1.3 | 1 | core: extract-json + messy reply fixtures | todo | |
| T1.4 | 1 | core: context trimming and prompt builder (existing mode) | todo | |
| T1.5 | 1 | plugin: inspect selection and design system | todo | |
| T1.6 | 1 | plugin: render frame, text, rectangle, ellipse | todo | Unverified until user checks in Figma |
| T1.7 | 1 | plugin: components, instances, copy | todo | |
| T1.8 | 1 | plugin: run log and rollback | todo | |
| T1.9 | 1 | ui: Create, Preview, Inspect screens with copy and paste flow | todo | |
