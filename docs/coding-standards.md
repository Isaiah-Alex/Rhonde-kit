# Coding standards

> **Read when:** writing or reviewing any TypeScript or Svelte.
> **Related:** [folder-structure.md](folder-structure.md), [architecture.md](architecture.md)

## TypeScript
- `strict`, plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride` in `tsconfig.base.json`.
- No `any`. If unavoidable, add `// why:` with the reason.
- Use named exports. Svelte components and tool configuration files may use required default exports.
- Prefer `type` for data shapes inferred from Zod. Use `interface` for contracts that others implement.
- Use `unknown` for external data and narrow with the schema.
- Exhaustive `switch` on unions with a `never` check.

## Errors
- Expected failures return `Result`. See [architecture.md](architecture.md).
- Do not throw across package or runtime boundaries.
- Do not swallow errors. Log with context (no secrets) or return them.

## Functions and files
- Small, single-purpose functions. About 40 lines or fewer.
- Pure functions in `core`. Side effects at the edges.
- File over about 300 lines: split.
- Names say what a thing is or does. Avoid abbreviations except common ones (id, url, ui).

## Async
- Always handle rejections. No floating promises (lint rule on).
- Cancellable work takes an `AbortSignal`.
- No timers for ordering. Await the thing.

## Comments
- Explain why, not what. Link to the doc or decision when a rule comes from one.
- No commented-out code.

## Logging
- Use a small `log` helper per package. No stray `console.log` in committed code.
- Never log keys, headers or full prompts by default.

## Dependencies
- Standard library and platform first. Add a package only with a reason in [DECISIONS.md](DECISIONS.md).
- Pin versions. Prefer small, maintained, MIT-compatible packages.

## Svelte
- Props typed. Events typed.
- No Figma or provider calls inside components. Use `services/` and `stores/`.
- Styles scoped, using `--rk-*` tokens. See [ui-guidelines.md](ui-guidelines.md).

## Tooling
ESLint with TypeScript rules, Prettier for formatting, Vitest for tests. CI runs typecheck, lint, test, build and boundary check.
