---
name: extend-plan-schema
description: Use when adding or changing a node type, property, token type, component feature or reaction in the Rhonde Kit plan format, including the renderer support for it.
---

# Extend the plan schema

Docs: `docs/plan-schema.md`, `docs/figma-api-notes.md`, `docs/prompts.md`.

1. Check the official Figma docs for the API you will call (`docs/references.md`). Note any plan-limit or permission caveat.
2. Add the field to the Zod schema in `packages/core/src/schema`. Keep the change additive. If it cannot be, stop and ask.
3. If a version bump is unavoidable, record a decision first and add an upgrade step.
4. Add checks in `packages/core/src/validate` for references and limits. Errors need a code, path and hint.
5. Add fixtures: one valid and at least one invalid plan in `tests/fixtures/plans/`. Add unit tests.
6. Implement rendering in `packages/plugin/src/render` (or `tokens/`, `components/`, `prototype/`). Respect render order. Track created nodes in the run log so rollback works.
7. Update the prompt rules in `packages/core/src/prompts` and bump `PROMPT_VERSION`.
8. Update `docs/plan-schema.md` in the same commit.
9. Run `npm run typecheck lint test build check:boundaries`.
10. Use skill `figma-manual-test` for the rendering check, then `finish-task`.
