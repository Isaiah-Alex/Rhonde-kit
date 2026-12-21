# UI screens and flows

> **Read when:** building or changing a screen.
> **Related:** [ui-guidelines.md](ui-guidelines.md), [providers.md](providers.md), [architecture.md](architecture.md)

## Navigation
Bottom tab bar: Create, Inspect, Prototype, History, Settings. Connection status is shown in the header of Create.

Phase 1 exposes Create, Inspect and History. Create prepares a prompt to copy, checks a pasted reply or plan and shows an inline preview. History exports the local log and previews the generated layers eligible for removal before confirmation.

## Create
Inputs: mode (Existing design system, From scratch, Edit), request text, scope (selection, page), AI source.
Actions: Generate, or Copy prompt when the source is Copy and paste.
Flow: Generate → progress → Preview. Copy and paste: Copy prompt → paste reply field → Check → Preview.

## Preview
Shows what will be created, changed and reused, counts of nodes, and any warnings (missing fonts, plan-limit issues). Buttons: Create in Figma, Back, Copy fix request (when invalid). Nothing is created before Create in Figma.

## Inspect
Inspect selection or design system. Output is JSON shown in a code box with Copy and Download. Used for copy and paste workflows.

## Prototype
Pick source screens (selection), describe flow or choose automatic. Same AI source choices as Create. Shows a list of planned links, then Apply.

## History
List of past runs from the run log with time, mode, status and counts. Actions: export log, undo a run (removes layers it created, with confirmation).

## Settings
- Connections: list of providers, status, Add key, Remove key, Test. Notice about data sent and free-tier terms.
- Model: picker with Free and Paid labels and a Refresh button.
- Behaviour: key storage (remember or session only), history size, limits.
- About: version, licence, links.

## Connect (first run)
Choose how to use AI: Copy and paste (no setup), Free provider, or Own API key. Works without any account.

## Error copy
Use the same short pattern: what happened, why if known, what to try. Example: "The AI reply was not valid JSON. Copy the fix request and send it back."

### Error recovery

The error banner offers **Copy debug info**. Copy feedback stays beside the error and a read-only field appears if manual copying is needed. Replace the reply and choose **Check plan** to try again. After an interrupted render, inspect the canvas and History before creating again. A timeout does not confirm that rendering stopped.

One **Check plan** lists all unavailable fonts together in the banner, one line per distinct family and style. The check includes linked text styles and edits to copied text. If Figma cannot identify a missing face in copied text, a separate warning appears alongside the known fonts. Resolve the list and check again. Font names stay out of **Copy debug info**.

For new text, Check plan tries the requested name first. If that fails, it checks the current Figma font list for a single equivalent spelling. For example, a font listed as “Sample Sans Semibold” with style “Regular” can match family “Sample Sans” with style “Semi Bold”. Ordinary “Sample Sans Regular” cannot satisfy that request.

If the check still fails, the banner distinguishes an absent name, an ambiguous match and a listed font that failed to load when the catalogue is available. Check the family and style in Figma's font picker. A locally installed file may not yet appear there.
