# Figma Desktop smoke test

Use a blank Figma Design draft with no selection. From the repository root, run `npm ci` and `npm run build`.

The manifest uses a local development ID, following [Figma's starter template](https://github.com/figma/ai-plugin-template/blob/main/plugin/manifest.json). Publishing requires the final Figma-assigned ID.

1. In Figma Desktop, open **Plugins → Development → Import plugin from manifest** and select the repository's `manifest.json`. Expect **Rhonde Kit** to appear under **Development**.
2. Run **Rhonde Kit**. Expect a panel with “Hello from Rhonde Kit” and “The plugin is running in Figma.” A blank panel, clipping or a load error is a failure.
3. Close and relaunch the plugin in each Figma appearance setting, Light and Dark. Expect readable text and a panel background matching the editor. Restore the original setting.
4. Open the development console and check for errors during launch. Verify that the blank draft still has zero layers.

Record the app and OS versions, which steps passed, and any sanitized error text. Plan fixtures are in [tests/fixtures/plans](../fixtures/plans/README.md) for later schema and rendering checks.

## Result

On 20 December 2026, the user confirmed the Figma Desktop import and launch with a screenshot. The dark-mode panel showed both expected lines without visible clipping. Light mode, relaunch, developer console output, and the layer count remain unverified.
