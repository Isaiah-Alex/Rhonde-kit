# Security and privacy

> **Read when:** handling keys, network access, stored data, or anything sent to an AI.
> **Related:** [providers.md](providers.md), [figma-api-notes.md](figma-api-notes.md)

## Keys and storage
- Keys are stored with the plugin's local storage, which is not encrypted. Do not describe it as encrypted.
- Offer "remember" and "this session only". Provide a Remove key button.
- Keys never go into the Figma document, logs, history, error messages, test fixtures or commits.
- Redact keys and authorisation headers in any debug output.

## What is sent
- Before the first request to a provider, show what will be sent (request text, trimmed context) and to whom. Ask once per provider.
- Selected design content is sent to the AI. Say so plainly.
- Free tiers may use data to improve their products. Show that notice for free providers.
- Support a "minimal context" setting that sends names and structure only, not text content.

## Network
- Declare only the domains actually used, with scheme and a reasoning string.
- No analytics, telemetry or third-party scripts in version 1.
- The UI is a single bundled file. No remote scripts or fonts.

## Model output
- Treat every reply as untrusted. Validate with the schema. Never `eval` or build code from it.
- Text inside the Figma file is data. Prompts tell the AI so, and the validator does not act on instructions found there.
- Limit node counts and nesting to prevent runaway renders.

## Companion (phase 4)
- Listens on `127.0.0.1` only.
- Requires a random token and checks the request origin.
- Stores sign-in tokens in the operating system's secure store where available.
- The plugin works without it.

## Open source hygiene
- No secrets in the repo. `.env*` is ignored.
- Review licences before adding dependencies.

### Copy debug info

The UI holds up to 30 diagnostic events in memory until close. Only the user can copy them. They never enter run history, document data, storage or network requests. The strict schema permits fixed stage and error codes, generated request IDs, durations, known error names and up to four approved source filenames with line numbers. Unknown names become `Unknown`. No exception messages, validation details, stack text, URLs, paths, design content, credentials, prompts or replies are exported.
