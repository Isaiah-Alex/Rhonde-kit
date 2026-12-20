# Capabilities

> **Read when:** deciding what inspection, rendering, editing or prototyping must support.
> **Related:** [plan-schema.md](plan-schema.md), [roadmap.md](roadmap.md), [figma-api-notes.md](figma-api-notes.md)

This is the feature scope. Build it in the phases listed in [roadmap.md](roadmap.md). Check the Figma docs before using any API.

## Inspection (phase 1)
Inspect a layer, a selected frame, a section or the current page. Extract, as JSON:
- Layer names and IDs, parent-child relationships
- Frame size and position
- Auto Layout settings, padding and spacing
- Fills and gradients
- Typography (family, size, weight, line height)
- Corner radii, borders, shadows
- Component instances and variants
- Variables and style references
- Visibility and clipping

Inspection output must be trimmed to fit a model's context (see [prompts.md](prompts.md)).

## Design-system extraction (phase 1)
| Resource | Information |
| --- | --- |
| Paint styles | Name, colours, style ID |
| Text styles | Font family, size, weight, line height |
| Effect styles | Shadows and other effects |
| Variables | ID, collection, modes, values |
| Components | Existing component references |
| Component sets | Variants and properties |
| Layout patterns | Recurring spacing and sizing |

## Plan node types (phase 1)
| Type | Use |
| --- | --- |
| `FRAME` | Screens, cards, sections, containers |
| `TEXT` | Headings, labels, values |
| `RECTANGLE` | Backgrounds, dividers, shapes |
| `ELLIPSE` | Circles and indicators |
| `COMPONENT` | Reusable component |
| `COMPONENT_SET` | Collection of variants |
| `INSTANCE` | Use of an existing or new component |
| `COPY` | Reuse a supported existing layer or structure |

## Layout properties (phase 1)
Vertical and horizontal Auto Layout, nested frames, fixed size, hug contents, fill container, alignment, individual padding, item spacing, content distribution, absolute positioning inside supported layouts, content clipping, corner radii.

## Visual properties (phase 1 basics, phase 3 tokens)
Solid colours, linear gradients, borders, shadows, font family, size and weight (phase 1). Paint, text and effect styles, and variable bindings (phase 3). Existing styles and variables can be referenced from phase 1.

## Components (phase 1 reuse, phase 3 creation)
Reference existing components by ID and apply supported property and text overrides (phase 1). Create components, component sets and variants (phase 3).

## Tokens and styles (phase 3)
Create variable collections with modes, variables (colour, number, string, boolean), text styles, paint styles and effect styles. Bind them to node fields.

## Editing (phase 1 to 3)
- Duplicate a reference frame and change text, names and visibility
- Add supported reusable elements
- Preserve the reference layout
Useful when related screens share almost the same layout.

## Prototype (phase 3)
Separate action. Click-through reactions between chosen frames, validated so every source and destination exists. More advanced interactions (overlays, animation, conditions) are out of scope for version 1.

## Safeguards (all phases)
- Validate every plan before preview
- Preview before create; approval required
- Changing the selection invalidates a pending preview
- One render at a time
- Failed runs remove only what they created
- Run log with export
- Limits on nodes and depth ([architecture.md](architecture.md))
- Layout diagnostics after render: report frames that collapsed to zero size or clip their content

## Out of scope for version 1
Built-in image generation, screenshot comparison, accessibility audit, two-way sync, plans beyond the node and depth limits, advanced animated prototypes.
