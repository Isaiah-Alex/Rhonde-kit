# Documentation map

Every doc starts with **Read when** and **Related**. Load only what your task needs.

| Doc | Purpose |
| --- | --- |
| [product.md](product.md) | What Rhonde Kit does, modes, non-goals |
| [capabilities.md](capabilities.md) | What inspection, rendering and editing must support |
| [architecture.md](architecture.md) | Packages, boundaries, runtime split, main flows |
| [folder-structure.md](folder-structure.md) | Full TypeScript tree and where each kind of code goes |
| [plan-schema.md](plan-schema.md) | The JSON plan contract (version 1) |
| [providers.md](providers.md) | AI provider adapters, errors, copy and paste mode |
| [prompts.md](prompts.md) | Built-in design instructions and prompt assembly |
| [figma-api-notes.md](figma-api-notes.md) | Figma API constraints and gotchas |
| [ui-guidelines.md](ui-guidelines.md) | Theme tokens, icons, motion, accessibility |
| [ui-screens.md](ui-screens.md) | Screens, states and interaction flows |
| [security-privacy.md](security-privacy.md) | Keys, network access, data handling |
| [testing.md](testing.md) | Test layers, fixtures, manual Figma checks |
| [coding-standards.md](coding-standards.md) | TypeScript rules and conventions |
| [workflow.md](workflow.md) | Session cycle, commits, logs, handoff |
| [roadmap.md](roadmap.md) | Phases, tasks and acceptance checks |
| [PROGRESS.md](PROGRESS.md) | Current phase, next task, task status |
| [DECISIONS.md](DECISIONS.md) | Dated decision log |
| [references.md](references.md) | Official documentation links |

Skills live in `.agents/skills/`. Each skill lists the docs it depends on.

## Doc rules
- A fact lives in one doc. Other docs link to it.
- Change behaviour and its doc in the same commit.
- Keep docs short. Split a doc rather than grow it past about 250 lines.
