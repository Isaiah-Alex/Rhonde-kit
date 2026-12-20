# Workflow

> **Read when:** starting, finishing or handing off a task.
> **Related:** [PROGRESS.md](PROGRESS.md), [DECISIONS.md](DECISIONS.md), [testing.md](testing.md), skill `finish-task`

## Session cycle
1. Read `AGENTS.md` and `docs/PROGRESS.md`. Pick the next unfinished task.
2. Load the docs the routing table names for that task.
3. Read the official docs for any API you will touch ([references.md](references.md)).
4. Write a plan in 5 lines or fewer: goal, files, tests, risks.
5. Implement in small steps. Test while working.
6. Update docs that describe changed behaviour.
7. Update `PROGRESS.md`. Add to `DECISIONS.md` if you decided something.
8. Report using skill `finish-task`.

## One task per session
If a task grows, stop, split it in `PROGRESS.md`, and ask before continuing.

## Git
- One branch per task: `phase-N/task-id-short-name`, for example `phase-1/T1-3-extract-json`.
- Commit messages in the form `type(scope): summary`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`. Example: `feat(core): extract JSON from model replies`.
- Small commits. Code, tests and docs for one change go together.
- Never commit keys, build output or large files.

## PROGRESS.md
Holds the current phase, a task table with status (`todo`, `doing`, `done`, `blocked`, `unverified`), and a short "Next" line. Update it at the end of every session. Do not turn it into a diary.

## DECISIONS.md
One entry per decision: ID, date, decision, reason, consequences. Add an entry when you choose a dependency, change a contract, resolve a conflict between docs, or learn that an API differs from the notes.

## Handoff
Leave the repository passing typecheck, lint and tests. State what is unverified. Put the next step in `PROGRESS.md`.

## Pull requests (when contributors join)
Describe the change, link the task or issue, list tests run, and note anything unverified in Figma.
