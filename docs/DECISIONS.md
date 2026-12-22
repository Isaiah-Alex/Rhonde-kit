# Decisions

> **Read when:** you need the reason behind a choice, or are about to make one.
> **Related:** [workflow.md](workflow.md)

Format: ID, date, decision, reason, consequences. Newest at the bottom.

| ID | Date | Decision | Reason | Consequences |
| --- | --- | --- | --- | --- |
| D-001 | 2026-12-20 | Open source under MIT | Owner's choice; lets anyone use and contribute | Use neutral examples; check dependency licences |
| D-002 | 2026-12-20 | Distribute as a Figma plugin | Native layers require running inside Figma | Published to Figma Community |
| D-003 | 2026-12-20 | TypeScript everywhere, npm workspaces | One language for sandbox, UI and helper; shared schema | Rust or Go not used unless a measured need appears |
| D-004 | 2026-12-20 | Svelte 5 and Vite single-file build for UI | Small bundle, simple stores | Plugin UI must be one HTML file |
| D-005 | 2026-12-20 | esbuild for the sandbox bundle | Fast, simple, single output file | |
| D-006 | 2026-12-20 | Zod as schema source of truth; generate JSON Schema | Types and validation from one place | Check Zod docs for the export method |
| D-007 | 2026-12-20 | Copy and paste is a provider, built first | Free for everyone, no keys | Same validation and preview as API flow |
| D-008 | 2026-12-20 | No user accounts in version 1 | Keeps cost zero; local-first | Settings and history in local storage |
| D-009 | 2026-12-20 | Claude consumer plan logins are not used | Not permitted for third-party apps | Claude via API key or copy and paste |
| D-010 | 2026-12-20 | Sign in with ChatGPT only in phase 4 through the companion | Needs a local redirect; open-source apps qualify | Do not copy DevKit code (noncommercial licence) |
| D-011 | 2026-12-20 | Plan format starts at version 1 and is additive after first release | No older plans exist; stable format helps users who save plans | A breaking change needs a decision and a version bump |
| D-012 | 2026-12-20 | Product name: Rhonde Kit (chosen by the owner; replaces the suggested name Draftloom) | Owner's choice | Check Figma Community, GitHub and npm for conflicts before release; logo stays a placeholder |
| D-013 | 2026-12-20 | Built from scratch; no legacy code | Owner has no earlier code to port | Feature scope comes from `docs/capabilities.md`; no `legacy/` folder or migration doc |
| D-014 | 2026-12-20 | Pin Node 22.24.0, npm 10.9.9, TypeScript 6.0.3 and `@types/node` 22.20.8 | Reproducible workspaces and Node tooling. The TypeScript 6 compiler is supported by the lint and Svelte checkers | Commit the npm lockfile. TypeScript is Apache-2.0 and Node types are MIT |
| D-015 | 2026-12-20 | Pin `eslint`, `@eslint/js`, `typescript-eslint` and `eslint-plugin-svelte` | Check JavaScript, TypeScript and Svelte, including floating promises in typed source | MIT. Tool configuration files may use required default exports |
| D-016 | 2026-12-20 | Pin `vitest` and `vite`; use `test.projects` | Run isolated package and tooling tests using the current Vitest config API | MIT. Replaces the retired `vitest.workspace` convention |
| D-017 | 2026-12-20 | Pin `svelte`, `svelte-check`, `prettier` and `prettier-plugin-svelte` | Compile the UI, check its types and format its source | MIT. Formatting checks are available separately |
| D-018 | 2026-12-20 | Pin `@figma/plugin-typings` only in `plugin` | Type-check the Figma sandbox against the official API | MIT. Other workspaces have no implicit Figma globals |
| D-019 | 2026-12-20 | Check workspace imports using the TypeScript and Svelte parsers | Enforce dependency direction across imports, re-exports and dynamic imports | Reuse existing dependencies. The build fails on boundary violations |
| D-020 | 2026-12-20 | Build the sandbox with `esbuild` and the UI with `@sveltejs/vite-plugin-svelte` and `vite-plugin-singlefile` | Emit a script and self-contained HTML for Figma's two runtimes | MIT. Exact versions are in the workspace manifests. The standard manifest grants no network domains |
| D-021 | 2026-12-20 | Keep browser request spikes in a separate Figma build | Test one provider origin at a time without granting network access to the smoke plugin | OpenRouter returned HTTP 200 from the Figma Desktop iframe. Gemini and Anthropic have terminal preflight results only. See [the provider matrix](providers.md#phase-0-results) |
| D-022 | 2026-12-20 | Record provider restrictions separately from network results | OpenAI directs standard keys to a backend. OpenCode limits free chat models to its own clients | Those routes have documentation results. The Phase 0 harness covers OpenRouter, Gemini and opt-in Anthropic |
| D-023 | 2026-12-20 | Use separate local development IDs for the smoke plugin and provider test | The [official starter template](https://github.com/figma/ai-plugin-template/blob/main/plugin/manifest.json) demonstrates a local ID. Separate IDs distinguish the two imports | User confirmed the smoke plugin loads in Figma Desktop. Replace its local ID with a Figma-assigned ID for publication |
| D-024 | 2026-12-20 | Pin Zod 4.6.7 in core | One runtime schema supplies validation, TypeScript types and Draft 2020-12 JSON Schema | MIT. The executable validator also checks plan relationships and Figma preflight checks references and fonts |
| D-025 | 2026-12-20 | Reuse existing Figma components and snapshot existing variable values in Phase 1 | The owner approved the reuse-only scope for components and current-value behavior for variables | Component creation and live variable bindings are Phase 3. The instance acceptance test uses a seeded Design draft |
| D-026 | 2026-12-21 | Accept UI replies from the top-level Figma editor at `https://www.figma.com` | The Desktop plugin wrapper is an intermediate iframe, and the editor sends the replies | Validate the envelope and match request IDs as before. Keep accepting messages from the immediate parent |
| D-027 | 2026-12-22 | Guard async work and clipboard results separately. Defer the Create state machine | A delayed clipboard success could erase a newer failure. The freeze remains unreproduced | Superseded operations cannot replace newer feedback. Render approval and the sandbox lock remain in force |
| D-028 | 2026-12-22 | Keep 30 strictly validated diagnostic events in UI memory | Designers need shareable failure details without document data | Discard all message text and raw stacks. Guard sandbox entry points because the [Figma event API](https://developers.figma.com/docs/plugins/api/properties/figma-on/) has no global exception event |
| D-029 | 2026-12-22 | Show missing font families and styles locally in the preflight banner | A Desktop report identified MISSING_FONT without naming the font | Keep design data out of copied diagnostics. Compare mixed reference text with available faces only when Figma reports missing fonts |
| D-030 | 2026-12-22 | Collect distinct effective fonts before reporting load failures | Designers need to resolve all unavailable faces in one pass | Preflight checks linked styles, explicit fonts, defaults only when used, and edited reference text. No preview or render proceeds with unresolved fonts |
| D-031 | 2026-12-22 | Retry a failed plan font under a unique equivalent name from Figma | A font can encode weight in either its family or its style. Case and spacing can vary between tools | Preserve weight and slant, load the exact Figma pair and render from a prepared copy. Never guess between candidates or override a linked style or copied text |
| D-032 | 2026-12-22 | New plan frames default to transparent at every level | Figma's white default exposed unwanted strips behind layout rows | Explicit backgrounds and linked styles remain authoritative. Existing layers and copied paints are unaffected. Plans relying on implicit white need an explicit white fill when rendered again |
| D-033 | 2026-12-22 | Reserve a narrow Phase 1 exception for generated icon and brand placeholder components after the Desktop spike | Repeated icons need editable instances without enabling general component creation | Keep one same-page tray per run and resolve colors as fixed values. General component creation and live binding remain Phase 3 |
| D-034 | 2026-12-22 | Resolve named brands from file components or labeled placeholders | [Lucide v1 excludes brand logos](https://lucide.dev/brand-logo-statement) | Never invent a lookalike. Defer a [Simple Icons](https://simpleicons.org/) pack to a future opt-in feature with brand-guideline links |
