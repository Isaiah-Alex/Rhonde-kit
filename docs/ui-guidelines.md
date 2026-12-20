# UI guidelines

> **Read when:** writing any Svelte code or styles.
> **Related:** [ui-screens.md](ui-screens.md), [coding-standards.md](coding-standards.md)

Functionality first. Keep the interface plain, familiar to Figma users, and consistent.

## Theme
- Open the UI with Figma theme colours enabled. Figma then provides CSS variables such as `--figma-color-bg` and `--figma-color-text` for light and dark themes. Check [references.md](references.md) for the current list.
- `ui/src/styles/tokens.css` maps Figma variables to Rhonde Kit tokens (`--rk-bg`, `--rk-text`, `--rk-border`, `--rk-accent`, `--rk-danger`, spacing, radius, font sizes).
- Components use `--rk-*` tokens only. No hex, rgb or named colours in components.
- Spacing on a 4px scale. Corner radius from tokens.

## Icons
- Use Lucide icons through one wrapper component, `components/Icon.svelte`.
- Every icon animates on hover or click (for example a small rotate, nudge or scale). Keep animations under 200ms.
- Respect `prefers-reduced-motion`: reduce to no motion.
- Icon-only buttons need an accessible name and a tooltip.

## SVG and logo
- Any SVG that carries colour leaves room for a light-mode version: use `currentColor` or token-driven fills, or ship `-dark` and `-light` files.
- The logo is a placeholder: `assets/logo-dark.svg` and `assets/logo-light.svg`. Do not design a logo.

## Layout
- Default plugin size about 360 x 560. One column. Sticky action bar at the bottom.
- Group by task: input, model or connection, preview, action.
- Show progress for any action over one second, with a Cancel button for network calls.

## States
Every screen handles: empty, loading, error, success, disabled. Errors say what happened and what to do, in plain words. Never show raw stack traces or keys.

## Accessibility
- Full keyboard use with visible focus.
- Text contrast of at least 4.5:1 in light and dark.
- Labels on every input. Status changes announced with `aria-live`.

## Components
Small and reusable: `Button`, `Field`, `Select`, `Banner`, `Icon`, `ModelPicker`, `CodeBox`, `Stepper`. A component takes props, emits events, and holds no provider or Figma logic.
