# Providers

> **Read when:** adding or changing an AI source, key handling, model lists or error mapping.
> **Related:** [security-privacy.md](security-privacy.md), [prompts.md](prompts.md), skill `add-provider`

## Interface
```ts
interface Provider {
  id: string;
  label: string;
  kind: 'manual' | 'api' | 'local';
  capabilities: { structuredOutput: boolean; streaming: boolean };
  listModels(cfg: ProviderConfig, signal: AbortSignal): Promise<Result<Model[], ProviderError>>;
  generate(req: GenerateRequest, signal: AbortSignal): Promise<Result<GenerateResult, ProviderError>>;
}
interface Model { id: string; label: string; contextTokens?: number; free: boolean; structuredOutput: boolean }
interface GenerateRequest { system: string; user: string; model: string; maxOutputTokens: number; json: boolean }
interface GenerateResult { text: string; finish: 'stop' | 'length' | 'other'; usage?: { inputTokens: number; outputTokens: number } }
```

## Error codes
`auth`, `rate_limit`, `quota`, `network`, `too_large`, `bad_response`, `cors_blocked`, `cancelled`. Every adapter maps its failures to these. Messages shown to users never include keys or full request bodies.

`finish: 'length'` means the reply was cut off. Treat it as `too_large`: ask to split the request into one plan per screen.

## Adapters
| File | Covers | Phase |
| --- | --- | --- |
| `manual.ts` | Copy and paste. Builds the prompt for the clipboard, takes the pasted reply. No network | 1 |
| `openai-compatible.ts` | OpenAI, OpenRouter, OpenCode, and any server with the same chat format | 2 |
| `gemini.ts` | Google AI Studio | 2 |
| `anthropic.ts` | Claude API key | 2 |
| `local.ts` | Ollama, LM Studio through the companion or direct if allowed | 4 |

## Rules
1. Requests from the plugin iframe have a null origin. Confirm CSP, CORS and the provider's client credential policy before considering direct requests.
2. Record every Phase 0 test result in the table below and in [DECISIONS.md](DECISIONS.md).
3. Declare each provider domain in `manifest.json` `networkAccess.allowedDomains` with a `reasoning` string.
4. Model lists: fetch from the provider where possible, cache briefly, fall back to a small built-in list. Free models change often. Never rely on a fixed list alone.
5. Free tiers have rate limits and may use data for training. The UI shows a notice before the first request to each provider.
6. Retry only `rate_limit` and `network`, with backoff and a limit of 2. Respect `Retry-After`.
7. Every request supports `AbortSignal`. The UI has a Cancel button.
8. If `capabilities.structuredOutput` is true, request JSON output. Always validate anyway.
9. Never use a consumer chat subscription login for Claude. Sign in with ChatGPT is phase 4 and only through the companion, following OpenAI's current developer docs.

## Phase 0 results

Terminal preflights used `Origin: null` and the proposed POST header names. They sent no key or prompt. Authenticated results were recorded separately in Figma Desktop. See the [manual checklist](../tests/manual/provider-spike.md).
| Provider | Works from plugin iframe | Extra headers or settings | Date | Notes |
| --- | --- | --- | --- | --- |
| OpenAI | Documented backend requirement for standard keys | Server-side secret storage | 2026-12-20 | [API authentication guidance](https://developers.openai.com/api/reference/overview#authentication) |
| Anthropic | Unverified | `anthropic-dangerous-direct-browser-access: true`, `anthropic-version: 2023-06-01`, workspace browser access | 2026-12-20 | Terminal preflight returned HTTP 200, origin `*`, and accepted the requested headers. A live request can incur a charge. [Authentication](https://platform.claude.com/docs/en/manage-claude/authentication#browser-based-applications) |
| Gemini (AI Studio) | Unverified | `x-goog-api-key` | 2026-12-20 | Terminal preflight for `gemini-3.8-flash` returned HTTP 200, origin `null`, and accepted the requested headers. [Generate content](https://ai.google.dev/api/generate-content) |
| OpenRouter | Verified with HTTP 200 | Bearer key and `openrouter/free` | 2026-12-20 | User confirmed the authenticated result with a Figma Desktop screenshot. Terminal preflight returned HTTP 204 and origin `*`. [Free model router](https://openrouter.ai/openrouter/free/) |
| OpenCode | Free chat tier limited to OpenCode clients | Paid Console access would require a separate check | 2026-12-20 | [Console model access](https://opencode.ai/docs/console/models/#endpoints) |

## Copy and paste mode
1. **Copy prompt** builds the full prompt with `core/prompts` and puts it on the clipboard. If it is very long, offer a file download or numbered parts.
2. The user pastes the AI reply. `core/parse/extract-json.ts` strips code fences and surrounding prose.
3. On invalid output, **Copy fix request** puts a short repair message with the exact errors on the clipboard.
4. After this step the flow is identical to the API flow.
