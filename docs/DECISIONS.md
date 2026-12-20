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
