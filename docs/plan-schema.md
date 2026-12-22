# Plan schema (version 1)

> **Read when:** changing what a plan can express, validating plans, or writing renderer code.
> **Related:** [capabilities.md](capabilities.md), [prompts.md](prompts.md), [figma-api-notes.md](figma-api-notes.md), skill `extend-plan-schema`

The Zod schema in `core/src/schema` is the single source of truth. TypeScript types are inferred from it. JSON Schema is generated from it by `scripts/gen-schema.mjs` (check the current Zod docs for the export method).

Run `npm run gen:schema` to write `docs/generated/plan.schema.json`. The [fixtures](../tests/fixtures/plans/README.md) include complete plans that can be pasted into Figma.

## Compatibility
- The format starts at version 1. After the first release, changes are additive.
- A breaking change needs a decision in [DECISIONS.md](DECISIONS.md), a version bump and an upgrade function for the previous version.
- Phases add parts of the format (see [roadmap.md](roadmap.md)). Unsupported parts are rejected with a clear error until their phase.
- Unknown properties are rejected, with a clear error naming the property.

## Shape
```json
{
  "version": 1,
  "nodes": [
    { "key": "screen", "name": "Status screen", "type": "FRAME", "layout": { "direction": "VERTICAL", "gap": 12 } },
    { "key": "heading", "name": "Status heading", "type": "TEXT", "parent": "screen", "text": "All systems operational" }
  ]
}
```

## Rules
1. Every node has a unique `key` and a `name`. `parent` refers to a frame by its plan key. Nodes without a parent go on the active page.
2. Existing file resources use `{ "id": "123:45" }` or `{ "name": "Status badge" }`. Use IDs for duplicate names. `INSTANCE.component` accepts an existing component or component set. `COPY.source` accepts an existing frame, text, rectangle, ellipse or instance. A copy edit's optional `targetId` is a descendant of that source.
3. Node types are `FRAME`, `TEXT`, `RECTANGLE`, `ELLIPSE`, `INSTANCE` and `COPY`. Component, token and reaction creation are Phase 3 features.
4. Use `widthMode` and `heightMode` to choose `FIXED`, `HUG` or `FILL`. Pixel dimensions may accompany fixed sizing. Use `absolute: true` to position a child inside Auto Layout by `x` and `y`.
5. A new `FRAME` without `fills` or `fillStyle` is transparent, including at the top level. An empty `fills` array also means no paint. Specify a solid fill for an opaque background. A `COPY` retains its source paints. Fills support solid or linear-gradient paints. Colours may use `#RRGGBB`, `#RRGGBBAA`, or `{ "variable": { "id": "VariableID:1:2" } }`. The current variable value is resolved in the destination. Use `fillStyle`, `textStyle` and `effectStyle` to apply existing Figma styles.
6. Limits are in [architecture.md](architecture.md). Validation collects structured errors and the sandbox preflights Figma resources before creating layers.

## Validation output
`validate-plan` returns `Result<ValidPlan, ValidationError[]>`. Each error has `code`, `path` (JSON pointer), `message` and optional `hint`. Messages must be usable in a repair request sent back to the AI.

## Render order
Parents render before their children. Siblings follow their order in the plan. Existing resources and fonts are resolved in preflight.

## Adding to the schema
Follow skill `extend-plan-schema`. Update this doc, the prompt rules and fixtures in the same change.
