# Rhonde Kit

Open-source Figma plugin that turns structured design plans into native, editable Figma layers. Bring your own AI (free or paid), or copy and paste JSON from any chat app.

Phase 1 adds offline plan validation, preview, and creation of editable Figma layers. Open **Create** in the plugin and paste a plan or an AI reply. The separate provider connection test remains available for development.

With Node `22.24.0` and npm `10.9.9`, run `npm ci` and `npm run build`. Import `manifest.json` in Figma Desktop, then use the [Phase 1 checklist](tests/manual/phase-1.md) and [sample plans](tests/fixtures/plans/README.md). See [progress](docs/PROGRESS.md) for verification status.

License: MIT.
