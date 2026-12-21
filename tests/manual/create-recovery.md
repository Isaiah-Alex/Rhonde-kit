# B-1a Create recovery — unverified

Build with `npm run build`, import the development manifest in Figma Desktop and open a blank draft with no selection. Keep [the basic plan](../fixtures/plans/valid-basic-nodes.json) available.

1. Paste `{` and choose **Check plan** three times. Each time expect an error banner, an editable input and no layers.
2. Choose **Copy debug info** and paste into a local text editor. Expect extraction codes, no reply or document text, and the original banner still visible. If copying is blocked, select the read-only debug text manually.
3. Replace the entire reply with the basic plan and check it. Expect Preview. Choose **Back**, paste again and check again. Expect one current Preview and no created layers.
4. Change the selection or page. Verify the old approval disappears. Check again, then choose **Create in Figma** once. Verify one set of editable layers and check spacing, clipping, size and fonts.
5. If a render fails, inspect the canvas and History for leftover generated layers. Check another valid paste without reopening. After a timeout, confirm the previous run has stopped before approving a new render.
6. Reopen the plugin and trigger one invalid paste. The copied diagnostics should contain only the new session's failure.

If the panel freezes, note the last action, whether Check plan is disabled, the Desktop version and the first error code. Share sanitized debug info when available. Keep private replies, layer names and credentials out of reports.

## Missing font banner

1. In a copy of the basic plan, set a TEXT node's font to `{"family":"Unavailable Sample Family","style":"Bold"}`. Check the plan. Expect the banner to name **Unavailable Sample Family Bold** and no layers to appear.
2. Copy debug info. Expect `prepare` and `MISSING_FONT` without any font names. Restore the original plan and check again. Expect Preview.
3. If a reference layer has mixed fonts and one is missing, try a COPY text edit. Only missing faces should be named. The source must remain untouched.
4. Duplicate the unavailable TEXT node with unique keys. Repeat its font once, then add another style of the same family and a different unavailable family. Choose **Check plan** once. Expect three distinct lines in one banner, no duplicate and no new layers.
5. Fix one face everywhere it appears and check again. Expect only the two unresolved faces. Fix both and confirm Preview returns.

## Equivalent font names — unverified

1. Confirm the family and style in the Figma font picker. For a family with a Semibold face, try the same TEXT plan with Semibold, Semi Bold and Semi-Bold. Check Preview, approve and inspect the rendered weight. Repeat with a second family and an italic weight.
2. Where a weight appears in the family name with style Regular, request that weight as a style of the base family. Confirm the generated layer uses the exact pair from the picker. The pasted plan should remain unchanged.
3. Choose a family with only Regular and request Semibold. Expect a font error, no substitution and no created layer. If Figma lists the exact face but refuses to load it, expect a load failure rather than an installation claim.
