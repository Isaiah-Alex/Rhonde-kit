---
name: edit-prompts
description: Use when changing the built-in design instructions, prompt assembly, context trimming or repair messages sent to an AI.
---

# Edit prompts

Docs: `docs/prompts.md`, `docs/plan-schema.md`.

1. Decide which layer changes: common rules, a mode's rules, schema text, trimming or repair.
2. Edit only the matching file in `packages/core/src/prompts` or `context`.
3. Keep rules short and testable. If the validator can enforce a rule, enforce it in `core/src/validate` too.
4. Bump `PROMPT_VERSION`.
5. Update or add prompt tests: required sections present, schema included, trimmed prompt fits the budget, no keys or user data in templates.
6. Measure the prompt size for each mode and note large changes in the report.
7. Update `docs/prompts.md` if the rules or order changed.
8. Run the tests, then `finish-task`.
