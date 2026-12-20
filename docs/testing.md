# Testing

> **Read when:** writing tests or finishing a task.
> **Related:** [coding-standards.md](coding-standards.md), skill `figma-manual-test`, skill `finish-task`

## Layers
| Layer | Tool | Covers |
| --- | --- | --- |
| Unit | Vitest | `core`: schema, validation, parsing, trimming, prompts, upgrades |
| Adapter | Vitest with mocked `fetch` | `providers`: request shape, error mapping, abort, retry |
| Plugin logic | Vitest with a small fake of the Figma objects used | Ordering, run log, rollback, reference resolution |
| Manual in Figma | Checklists in `tests/manual/` | Rendering, layout, fonts, variables, prototype |

Tests cannot prove rendering. Anything that needs Figma is **unverified** until the user confirms.

## Fixtures
- `tests/fixtures/plans/valid-*.json` and `invalid-*.json`, each named for what it shows.
- `tests/fixtures/replies/` holds real-looking messy replies: code fences, leading prose, trailing commentary, truncated JSON.
- `tests/fixtures/inspections/` holds sample inspection output with no private data.

## Rules
1. Write the test with the code. Bug fixes start with a failing test.
2. Cover failure paths: invalid plan, missing reference, over limits, provider errors, cancelled request.
3. No network in tests. No real keys.
4. Keep tests fast. The full suite should run in seconds.
5. Do not snapshot large objects. Assert the parts that matter.

## Commands
`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run check:boundaries`. Define them in the root `package.json` in Phase 0.

## Manual checklist
Each task that touches rendering adds or updates a checklist in `tests/manual/`: setup, steps, expected result. Use skill `figma-manual-test`.
