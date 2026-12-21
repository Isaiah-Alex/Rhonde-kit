# Architecture

> **Read when:** adding code that crosses packages, or unsure where logic belongs.
> **Related:** [folder-structure.md](folder-structure.md), [plan-schema.md](plan-schema.md), [providers.md](providers.md), [security-privacy.md](security-privacy.md)

## Runtime split
A Figma plugin has two runtimes that talk only through messages.

| Runtime | Package | Can do | Cannot do |
| --- | --- | --- | --- |
| Sandbox | `plugin` | Figma Plugin API, `figma.clientStorage` | DOM, UI |
| UI iframe | `ui`, `providers` | DOM, network requests | Figma API |
| Local helper (phase 4) | `companion` | Local sockets, OAuth redirect, local models | Be required by core features |

## Packages
| Package | Responsibility | May import |
| --- | --- | --- |
| `core` | Plan schema, validation, prompt building, JSON extraction, context trimming, message types, `Result` | nothing |
| `plugin` | Inspect, render, tokens, prototype, edit, history, storage | `core` |
| `providers` | One adapter per AI source, errors, model lists | `core` |
| `ui` | Screens, stores, orchestration of providers and core | `core`, `providers` |
| `companion` | Phase 4 local helper | `core` |

`scripts/check-boundaries.mjs` fails the build on any other import.

## Message protocol
All messages between `ui` and `plugin` are a typed union in `core/src/messages`. Each request has an `id`, and the reply and progress events use the same `id`. Both runtimes validate incoming messages. The sandbox validates the plan and owns a one-use preview tied to the page and selection. The UI confirms using the preview ID.

## Main pipeline
```mermaid
flowchart TD
  A[UI: user request] --> B[plugin: inspect selection]
  B --> C[core: trim context and build prompt]
  C --> D{AI source}
  D -->|API provider| E[providers: generate]
  D -->|Copy and paste| F[user pastes reply]
  E --> G[core: extract JSON and validate]
  F --> G
  G -->|invalid| H[repair request, max 2]
  H --> D
  G -->|valid| I[UI: preview]
  I -->|approve| J[plugin: render in order]
  J --> K[history log and result]
```

Render order: collections, variables, text and paint styles, effect styles, components, variants, screens, reactions.

## Error model
- Functions that can fail in expected ways return `Result<T, AppError>` from `core`. They do not throw.
- Throwing is for programmer errors only.
- `AppError` has a stable `code`, a user-safe `message`, and optional `details` for logs. Codes are listed in `core/src/errors.ts`.
- Provider errors map to the fixed set in [providers.md](providers.md).

## State and storage
- Settings, provider configs, keys and history live in `figma.clientStorage` through `plugin/src/storage`. The UI asks for them by message.
- UI state lives in Svelte state and stores. No global mutable state in `core`.
- The local run log records status, counts, and generated IDs. The sandbox marks generated layers with the run ID so confirmed undo can verify ownership even after the plugin reopens.

## Limits (start values)
500 nodes and 20 nesting levels per plan. Larger requests are split into one plan per screen. Change limits only in `core/src/validate/limits.ts`.

### Failure reporting and stale work

UI work checks its generation before applying progress, results or cleanup. A newer status also invalidates pending clipboard feedback. The page and selection revision still controls preview validity. Ignoring a stale response does not cancel a sandbox render.

The iframe handles errors and unhandled rejections. The sandbox guards startup, Figma callbacks and asynchronous dispatch. A validated `diagnostic` message carries sanitized metadata to the UI. Request diagnostics are accepted only while the ID is pending and the normal Result supplies the outcome. A standalone failure shows a recovery banner. A disconnected UI may only receive a Figma notification.
