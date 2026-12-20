# Folder structure

> **Read when:** creating a file or deciding where code goes.
> **Related:** [architecture.md](architecture.md), [coding-standards.md](coding-standards.md)

```text
rhonde-kit/
  AGENTS.md  README.md  LICENSE  CONTRIBUTING.md
  package.json            npm workspaces
  tsconfig.base.json      strict settings shared by all packages
  eslint.config.js  vitest.workspace.ts  .nvmrc  .gitignore
  manifest.json           Figma manifest (main -> dist/plugin.js, ui -> dist/ui.html)
  scripts/
    build.mjs             esbuild for plugin, Vite for ui, writes dist/
    check-boundaries.mjs  fails on illegal imports between packages
    gen-schema.mjs        writes docs/generated/plan.schema.json from core
  docs/                   see docs/README.md
  .agents/skills/         agent skills (SKILL.md per folder)
  tests/
    fixtures/plans/       valid and invalid plan JSON
    fixtures/inspections/ sample inspection output
    fixtures/replies/     messy model replies (fences, prose, truncation)
    manual/               Figma checklists (see docs/testing.md)
  packages/
    core/
      package.json  tsconfig.json
      src/
        index.ts          public exports only
        result.ts         Result type and helpers
        errors.ts         AppError and code list
        schema/
          plan.ts         root plan (version 1)
          nodes.ts        node types and layout/visual props
          tokens.ts       collections, variables, text, paint, effect styles
          components.ts   components, sets, variants, instances
          reactions.ts    prototype reactions
          json-schema.ts  export JSON Schema
        validate/
          validate-plan.ts   entry point
          check-references.ts keys, parents, components exist
          check-limits.ts    node count, depth
          limits.ts          limit constants
        context/
          inspection.ts   inspected-data types
          trim.ts         fit context to a token budget
          summarise.ts    compact design-system catalogue
        prompts/
          version.ts      PROMPT_VERSION
          build-prompt.ts assemble layers
          rules-common.ts rules-existing.ts rules-scratch.ts rules-prototype.ts rules-edit.ts
          repair.ts       build repair request from errors
        parse/
          extract-json.ts strip fences and prose, find the JSON
        messages/
          ui-to-plugin.ts plugin-to-ui.ts
    plugin/
      src/
        main.ts           showUI, message router
        router.ts         map messages to handlers
        inspect/          selection.ts design-system.ts serialize-node.ts
        render/
          render-plan.ts  ordered execution
          nodes/          frame.ts text.ts rectangle.ts ellipse.ts instance.ts copy.ts
          layout.ts paint.ts fonts.ts bind-variables.ts
        tokens/           variables.ts styles.ts
        components/       create-component.ts variants.ts
        prototype/        apply-reactions.ts
        edit/             copy-frame.ts apply-edits.ts
        history/          run-log.ts rollback.ts
        storage/          client-storage.ts
    providers/
      src/
        types.ts          Provider, GenerateRequest, GenerateResult
        errors.ts         ProviderErrorCode and mapping helpers
        http.ts           shared fetch wrapper, timeout, abort, retry
        registry.ts       list of providers
        manual.ts         copy and paste (no network)
        openai-compatible.ts  OpenAI, OpenRouter, OpenCode, local servers
        gemini.ts  anthropic.ts
        models.ts         model list fetching and caching
    ui/
      index.html  vite.config.ts  svelte.config.js
      src/
        main.ts  App.svelte
        screens/    Create.svelte Inspect.svelte Prototype.svelte History.svelte Settings.svelte Connect.svelte Preview.svelte
        components/ small reusable pieces (Button, Field, Icon, Banner, ModelPicker)
        stores/     settings.ts session.ts connection.ts
        services/   bridge.ts (typed messages) generate.ts (providers + core flow)
        styles/     tokens.css theme.css
        assets/     logo-dark.svg logo-light.svg (placeholders)
    companion/      phase 4: src/ server.ts auth/ local-models/
```

Tests sit next to the code as `name.test.ts`. Shared fixtures live in `tests/fixtures`.

## Where does it go?
| You are writing | Put it in |
| --- | --- |
| A new plan field or node type | `core/src/schema`, then `validate`, `plugin/src/render` |
| Something that calls `figma.*` | `plugin` only |
| Something that calls `fetch` | `providers` or `ui/services` only |
| Text sent to an AI | `core/src/prompts` |
| A type shared by UI and plugin | `core/src/messages` |
| A visual component | `ui/src/components` |
| A helper used by two packages | `core` if pure, else duplicate and note it in DECISIONS |

## Conventions
- File names: kebab-case. Svelte components: PascalCase.
- One concern per file. Split a file past about 300 lines.
- Barrel files (`index.ts`) only at package roots.
- No cross-package relative imports. Use the package name.
