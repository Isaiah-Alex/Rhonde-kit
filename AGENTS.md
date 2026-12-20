# AGENTS.md — Rhonde Kit

Rhonde Kit is an open-source Figma plugin. It turns structured JSON design plans (from an AI or pasted by the user) into native, editable Figma layers. TypeScript monorepo, npm workspaces. Current phase and next task: `docs/PROGRESS.md`.

## Start every session
1. Read this file and `docs/PROGRESS.md`.
2. Take the next unfinished task. One task per session.
3. Load only the docs your task needs (routing table). Never read the whole `docs/` folder.
4. State the task and the files you expect to change in 5 lines or fewer.

## Routing table
| Task touches | Read |
| --- | --- |
| Plan JSON, node types, properties | `docs/plan-schema.md`, skill `extend-plan-schema` |
| AI providers, keys, models | `docs/providers.md`, skill `add-provider` |
| Built-in design instructions, prompts | `docs/prompts.md`, skill `edit-prompts` |
| Figma API calls (inspect, render, tokens, prototype) | `docs/figma-api-notes.md`, `docs/architecture.md` |
| Interface | `docs/ui-guidelines.md`, `docs/ui-screens.md` |
| Where a file belongs | `docs/folder-structure.md` |
| Tests | `docs/testing.md`, skill `figma-manual-test` |
| Keys, network, privacy | `docs/security-privacy.md` |
| What the plugin must support (inspection, node types, layout, components) | `docs/capabilities.md` |
| Process, commits, logs | `docs/workflow.md`, skill `finish-task` |
| Code style | `docs/coding-standards.md` |
| Official documentation links | `docs/references.md` |

## Hard rules
1. Respect package boundaries in `docs/architecture.md`. `core` imports nothing from other packages. Only `plugin` calls the Figma API. Only `ui` and `providers` make network requests.
2. TypeScript strict. No `any` without a `// why:` comment. Use named exports except where Svelte or a tool's config loader requires a default.
3. Validate every model reply with the `core` schema before use. A reply is untrusted input.
4. Read the official docs (`docs/references.md`) before using any Figma, provider or library API. Do not rely on memory for method names, model names or limits.
5. Never delete or overwrite a user's layers without a preview and approval. On a failed run, remove only what that run created.
6. Never write keys or tokens into the Figma document, logs, history, errors or commits.
7. Plan format changes are additive after the first release. A breaking change needs a decision in `docs/DECISIONS.md` and a version bump.
8. Examples and fixtures use neutral content. No private data and no names or data from the owner's other projects.
9. UI: Figma theme variables or CSS tokens only, no static colours. Lucide icons with a hover or click animation. Any SVG leaves room for a light-mode version. Logo is a placeholder only.
10. Add a dependency only with a reason in `docs/DECISIONS.md`. Check its license is MIT-compatible.
11. Do not copy code from the OpenAI Sign in with ChatGPT DevKit (noncommercial license).

## Token budget
- Keep this file under two pages. Put detail in `docs/`.
- Medium reasoning by default. High only for schema design, architecture, or a bug that survived one attempt.
- Search for the lines you need before opening a file. Never read lock files or build output in full.
- Run tests for the package you changed while working. Run the full suite once at the end.
- Show failing test output only. Edit in place; do not rewrite whole files.
- If a task needs more than one session, split it in `docs/PROGRESS.md` and ask before starting.

## Definition of done
Type check, lint and tests pass. Build succeeds. Docs changed in the same commit as behaviour. `docs/PROGRESS.md` updated. Anything that needs Figma to verify is marked **unverified** with manual steps for the user (skill `figma-manual-test`). Report in 10 lines or fewer (skill `finish-task`).

## Stop and ask when
- A doc conflicts with official documentation or with another doc.
- A change would break the plan format or an existing contract.
- A provider's terms are unclear for this use.
- A task needs a paid service, an account or a server.
- The same fix has failed twice.
