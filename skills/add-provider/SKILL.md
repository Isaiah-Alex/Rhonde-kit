---
name: add-provider
description: Use when adding or changing an AI provider adapter, model list, key handling or provider error mapping in Rhonde Kit.
---

# Add a provider

Docs: `docs/providers.md`, `docs/security-privacy.md`, `docs/references.md`.

1. Find the provider's current official API docs, rate limits and terms. Add the links to `docs/references.md`. If terms are unclear for this use, stop and ask.
2. Test a browser request from the plugin iframe (null origin). Record the result and any required headers in the Phase 0 table in `docs/providers.md` and in `docs/DECISIONS.md`.
3. If the format matches the OpenAI chat format, extend `openai-compatible.ts` with a config entry instead of a new file.
4. Otherwise add `packages/providers/src/<name>.ts` implementing `Provider`. Map every failure to the fixed error codes. Support `AbortSignal`. Retry only rate limit and network errors.
5. Register it in `registry.ts`. Implement `listModels` with a small fallback list and mark free and paid models.
6. Add the domain to `manifest.json` `networkAccess.allowedDomains` with a reasoning string.
7. Tests with mocked `fetch`: success, bad key, rate limit, quota, truncated reply, cancel, malformed response. No real keys.
8. Make sure keys are never logged and error messages contain no secrets.
9. Update the UI Settings list through the registry, not hard-coded names.
10. Update docs, then `finish-task`.
