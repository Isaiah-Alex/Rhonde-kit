# Roadmap

> **Read when:** planning work or checking whether a phase is complete.
> **Related:** [PROGRESS.md](PROGRESS.md), [product.md](product.md)

Do phases in order. A phase ends only when its acceptance checks pass. Do not start the next phase without the user's approval.

## Phase 0: Spikes and setup
Tasks: workspace and tooling; manifest and a hello-world plugin that loads in Figma; provider browser-request tests; record results.
Accept: plugin loads in Figma Desktop. `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run check:boundaries` pass. The [provider table](providers.md) distinguishes authenticated iframe results from documented restrictions and preflight diagnostics.

## Phase 1: Core engine and copy and paste
Tasks: plan schema v1 core (nodes, layout, visuals); validation; JSON extraction; context trimming; prompt builder; inspect; render for the node types; run log and rollback; copy and paste UI; preview.
Accept: a plan renders native frames, text and shapes in a blank Design draft. A second fixture creates an instance and a copy in a draft seeded with those source layers. Messy replies in fixtures parse, and failed runs clean up their generated layers.

## Phase 2: Providers
Tasks: provider types and registry; adapters; model list and picker; key storage; repair loop; cancel; error display; domain declarations.
Accept: one free and one paid provider each generate a screen end to end; errors for bad key, rate limit and cancel are clear.

## Phase 3: Create from scratch and prototype
Tasks: plan schema additions (collections, variables, styles, variants, reactions); renderer support; scratch prompts; Prototype action.
Accept: from an empty file, a brief produces tokens, components with variants and two linked screens; plans from earlier phases still work.

## Phase 4: Companion
Tasks: local helper; Sign in with ChatGPT; local models.
Accept: core features still work with the companion off; the helper accepts only local, token-checked requests.

## Phase 5: Release
Tasks: onboarding; privacy text; error polish; manual checklist pass; README and CONTRIBUTING; Figma Community listing assets.
Accept: manual checklist passes on a clean Figma account; no private or owner-project content in examples; licence and notices correct.
