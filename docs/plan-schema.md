# Plan schema (version 1)

> **Read when:** changing what a plan can express, validating plans, or writing renderer code.
> **Related:** [capabilities.md](capabilities.md), [prompts.md](prompts.md), [figma-api-notes.md](figma-api-notes.md), skill `extend-plan-schema`

The Zod schema in `core/src/schema` is the single source of truth. TypeScript types are inferred from it. JSON Schema is generated from it by `scripts/gen-schema.mjs` (check the current Zod docs for the export method).

The [Phase 0 fixtures](../tests/fixtures/plans/README.md) capture intended examples using documented fields. The executable schema and generation command become available in Phase 1.

## Compatibility
- The format starts at version 1. After the first release, changes are additive.
- A breaking change needs a decision in [DECISIONS.md](DECISIONS.md), a version bump and an upgrade function for the previous version.
- Phases add parts of the format (see [roadmap.md](roadmap.md)). Unsupported parts are rejected with a clear error until their phase.
- Unknown properties are rejected, with a clear error naming the property.

## Shape
```json
{
  "version": 1,
  "collections": [{ "key": "color", "name": "Color", "modes": ["Light"] }],
  "variables": [{ "key": "primary", "collection": "color", "name": "color/primary", "type": "COLOR", "values": { "Light": "#1B5E20" } }],
  "textStyles": [{ "key": "body", "name": "Body/Medium", "font": "Inter", "weight": "Regular", "size": 14, "lineHeight": 20 }],
  "components": [],
  "nodes": [],
  "reactions": [{ "from": "homeButton", "trigger": "ON_CLICK", "to": "detailsScreen" }]
}
```

## Rules
1. Every item has a unique `key` within the plan. Items refer to each other by `key`, never by Figma ID.
2. Existing file resources are referenced by Figma ID or name exactly as the inspection reported them.
3. Node types: `FRAME`, `TEXT`, `RECTANGLE`, `ELLIPSE`, `COMPONENT`, `COMPONENT_SET`, `INSTANCE`, `COPY`.
4. Colours may be hex, a variable reference, or a paint style reference. Prefer references.
5. Limits: see [architecture.md](architecture.md). Validation reports every error it finds, not only the first.

## Validation output
`validate-plan` returns `Result<ValidPlan, ValidationError[]>`. Each error has `code`, `path` (JSON pointer), `message` and optional `hint`. Messages must be usable in a repair request sent back to the AI.

## Render order
collections, variables, styles, components, variants, nodes, reactions. A later stage may reference earlier stages by key.

## Adding to the schema
Follow skill `extend-plan-schema`. Update this doc, the prompt rules and fixtures in the same change.
