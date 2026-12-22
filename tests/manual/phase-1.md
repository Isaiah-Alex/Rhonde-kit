# Phase 1 Desktop verification

Build with `npm run build` and run **Rhonde Kit** from the repository manifest in a blank Figma Design draft. Use the [plan fixtures](../fixtures/plans/README.md).

1. Paste `valid-basic-nodes.json` in **Create** and click **Check plan**. Expect four entries in Preview and an empty layer list in Figma. Click **Create in Figma** and verify the frame contains editable text, a rectangle and an ellipse. Check the vertical spacing, dividers, padding and layer names.
2. Seed the draft with a local component named **Status badge** and a frame named **Reference card**. Paste `valid-existing-resources.json`, preview and create. Expect a linked instance and a new copy of the reference frame. Check that the seeded layers remain intact.
3. Inspect a selection, then a page or design system. Expect JSON with reported IDs and resource names. Open **Create**, enter a request, choose a scope and prepare a prompt. Check both copy and the structure-only setting.
4. Paste a fenced reply from the [reply fixtures](../fixtures/replies/). Expect a preview. Paste the truncated reply and duplicate-key plan. Expect an error and a copyable repair request.
5. Check a valid plan, then change the Figma selection or page. Expect the preview to close. Replace the text font family with an unavailable font and check again. Expect a font error with no new layers.
6. Open **History**, export the run log and review undo for a generated run. Cancel once, then approve removal from the review list. Confirm only the generated layers were removed. Repeat after adding an unrelated layer inside a generated frame. That layer must survive.
7. Test a reference to an existing color or number variable. Confirm the generated layer uses the value in its destination mode and that the variable can still be edited independently.
8. Reopen the built plugin and choose **Create → Prepare a prompt for a chat app**. Enter “Create a dark desktop login screen using Auto Layout” and click **Prepare prompt**. Expect `Rhonde Kit prompt v2`, the Auto Layout rules, and an example. Copy the new prompt into a fresh DeepSeek chat. Paste the reply into Rhonde Kit and click **Check plan**. Expect a preview without coordinate or sizing errors. If those errors recur, copy **Fix request** into the same chat and check the corrected reply. Record whether the first reply and the repair reached Preview. A failed check must leave the canvas untouched.

9. Paste [the transparent frame fixture](../fixtures/plans/valid-transparent-frames.json) into an empty draft. Expect five planned nodes and no changes before approval. Create once. The white “More options” label should sit directly on the dark panel, with no white strip. The small white swatch must stay white. Select the row and the outlined top-level frame and confirm both have empty Fill sections. The outlined frame must show the canvas through its center. Check the panel is 280 px wide, the text is visible and nothing is clipped. Review undo and confirm it removes only this run.

The router's automated failure test forces a create call to fail midway through a run and verifies cleanup. Record Desktop results below by step, with the app version if available.

## Verification status

On 20 December 2026, the initial Desktop launch rejected an import-like marker in a bundled dependency comment. The build now strips those comments and verifies that the sandbox script starts in a local VM with runtime code generation disabled. The rebuilt plugin's Desktop launch and canvas checks remain unverified.

On 21 December 2026, the user confirmed the panel launched and reported a timeout on Check plan. Desktop diagnostics showed replies from the top-level Figma editor around the plugin iframe. The bridge now accepts that sender at the Figma origin. Relaunch the rebuilt plugin and repeat step 1 to verify the fix.

On 21 December 2026, the generated Status card was visible on the canvas with all three child layers. Selecting the card and running Inspect returned valid inspection JSON with a count of four layers. The Current page and Design system scopes remain unverified.

The prompt v2 round trip through DeepSeek in step 8 is unverified. Automated tests validate the embedded example and the fix request for the reported coordinate and sizing errors.

Step 9 is unverified in Desktop. Automated tests cover omitted fills on both frame levels, empty fills, explicit paints, existing styles and copied frames.
