---
name: figma-manual-test
description: Use when a change affects what appears in Figma (rendering, tokens, components, prototype, inspection) and needs a manual check by the user.
---

# Manual Figma test

Docs: `docs/testing.md`.

You cannot see Figma. Do not claim a rendering change works until the user confirms.

1. Open or create `tests/manual/<feature>.md`.
2. Write: setup (file state, selection, plugin build to import), numbered steps, expected result for each step, and what a failure looks like.
3. Include a sample plan from `tests/fixtures/plans/` the user can paste.
4. Add checks for the usual problems: missing fonts, empty or clipped screens, wrong sizing, unlinked variables, leftover layers after a failed run.
5. Mark the task `unverified` in `docs/PROGRESS.md` and list the checklist in your report.
6. When the user reports results, update the checklist and the task status.
