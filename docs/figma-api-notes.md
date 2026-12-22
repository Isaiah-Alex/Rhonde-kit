# Figma API notes

> **Read when:** writing code in `packages/plugin` or editing `manifest.json`.
> **Related:** [architecture.md](architecture.md), [references.md](references.md), [security-privacy.md](security-privacy.md)

These notes are reminders, not the source of truth. Check [references.md](references.md) before using any method. Record anything you find that differs in [DECISIONS.md](DECISIONS.md).

## Manifest
- `main` points to the sandbox bundle and `ui` to the single-file UI.
- The Phase 0 smoke manifest uses Figma's API `1.0.0`, Figma Design as its editor, and a local development ID. See the [desktop checklist](../tests/manual/hello-world.md).
- `documentAccess` is `dynamic-page`. Use the async variants of document-reading methods (for example `getNodeByIdAsync`, `loadAsync` on pages).
- `networkAccess.allowedDomains` lists every AI domain with its scheme. Add a `reasoning` string. Use `devAllowedDomains` for local development only.
- Keep permissions minimal. Request only what a shipped feature uses.
- The regular Phase 0 build declares `allowedDomains: ["none"]`. The generated provider-test manifest grants the selected provider's origin for the local spike.

## Sandbox and UI
- Open the UI with theme colours enabled so Figma's theme variables are available. See [ui-guidelines.md](ui-guidelines.md).
- UI to plugin: `parent.postMessage({ pluginMessage }, '*')`. Plugin to UI: `figma.ui.postMessage`.
- Figma Desktop can deliver messages from the top-level editor around the plugin wrapper. Accept that sender at `https://www.figma.com` as well as the immediate parent, and validate the message envelope and request ID.
- Network requests go through the UI iframe.
- Build the sandbox as a single script with comments stripped except for legal notices. Figma Desktop rejected an import-like string inside an emitted dependency comment during the Phase 1 smoke test.

## Rendering
- Load every font with `figma.loadFontAsync` before setting text. Report a missing font and offer a fallback.
- Set Auto Layout mode before sizing and padding. Set sizing modes (`HUG`, `FILL`, `FIXED`) after the node is appended to its parent.
- A child cannot use `FILL` unless its parent has Auto Layout.
- Collapsed or clipped containers can leave a screen with a header and navigation but no body content. After rendering a screen, check that frames with children have non-zero size and that clipping does not hide content. See the diagnostics in `plugin/src/render`.
- Create nodes inside a run, track their IDs in the run log, and remove them on failure.

## Frame backgrounds

[Figma creates frames with a white background](https://developers.figma.com/docs/plugins/api/properties/figma-createframe/). Clear the default paints when a new plan FRAME omits both fills and a fill style. Check the plan type because a copied frame also has Figma type FRAME and must retain its paints.

## Variables and styles
- Variables belong to collections with modes. A plan may ask for more modes than the user's Figma plan allows. Catch that error, continue with available modes and report it.
- Bind variables to fields with the variable-binding methods. Check the API reference for which fields are bindable.
- Create text, paint and effect styles before nodes that reference them.

## Components
- Create components, then component sets from variants, then instances. Property overrides apply to instances, not to the main component.
- Instances of components from other files may be unavailable. Report and skip.

## Prototype
- Reactions are set with the async reactions method on the source node. Trigger and action shapes are in the API reference.
- Validate that destination frames exist before setting reactions.

## Storage
- `figma.clientStorage` is async, private to the plugin and size-limited. Wrap all access in `plugin/src/storage`. It is not encrypted.

## Selection
- A changed selection invalidates a pending preview.
- Do not run two renders at once.

### Font names during preflight

After an exact load failure on new, unlinked text, use the [available font list](https://developers.figma.com/docs/plugins/api/figma/#listavailablefontsasync) once per preflight. A unique name equivalent may be retried with Figma's exact pair. The prepared text spec must use the same pair during rendering. Use fresh results on the next check. Linked text styles and existing reference text retain their exact font requirements.
