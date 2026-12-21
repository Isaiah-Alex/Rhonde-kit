# B-1a Create recovery — unverified

Build with `npm run build`, import the development manifest in Figma Desktop and open a blank draft with no selection. Keep [the basic plan](../fixtures/plans/valid-basic-nodes.json) available.

1. Paste `{` and choose **Check plan** three times. Each time expect an error banner, an editable input and no layers.
2. Choose **Copy debug info** and paste into a local text editor. Expect extraction codes, no reply or document text, and the original banner still visible. If copying is blocked, select the read-only debug text manually.
3. Replace the entire reply with the basic plan and check it. Expect Preview. Choose **Back**, paste again and check again. Expect one current Preview and no created layers.
4. Change the selection or page. Verify the old approval disappears. Check again, then choose **Create in Figma** once. Verify one set of editable layers and check spacing, clipping, size and fonts.
5. If a render fails, inspect the canvas and History for leftover generated layers. Check another valid paste without reopening. After a timeout, confirm the previous run has stopped before approving a new render.
6. Reopen the plugin and trigger one invalid paste. The copied diagnostics should contain only the new session's failure.

If the panel freezes, note the last action, whether Check plan is disabled, the Desktop version and the first error code. Share sanitized debug info when available. Keep private replies, layer names and credentials out of reports.
