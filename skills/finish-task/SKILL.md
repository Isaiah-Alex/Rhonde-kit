---
name: finish-task
description: Use at the end of every Rhonde Kit task to run checks, update progress and decision logs, and write the short final report.
---

# Finish a task

Docs: `docs/workflow.md`, `docs/testing.md`.

1. Run `npm run typecheck`, `lint`, `test`, `build` and `check:boundaries`. Fix failures. Do not silence checks.
2. Confirm no keys, private data or owner-project names were added. Search the diff.
3. Update docs that describe changed behaviour.
4. Update `docs/PROGRESS.md`: set the task status and the Next line. Use `unverified` if Figma must confirm.
5. Add entries to `docs/DECISIONS.md` for dependencies, contract changes or API surprises.
6. Commit with `type(scope): summary` on the task branch.
7. Report in 10 lines or fewer:
   - Done: what changed
   - Files: main files touched
   - Tests: what ran and the result
   - Unverified: what the user must check in Figma, with the checklist path
   - Risks or questions
   - Next task
Do not paste file contents back.
