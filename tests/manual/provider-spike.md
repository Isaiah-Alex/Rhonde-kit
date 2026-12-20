# Figma Desktop provider connection test

Use a blank Figma Design draft and an account with an API key for the selected provider. Use a free-tier OpenRouter or Gemini account for a no-spend check. Anthropic may charge for each request and requires a workspace that permits browser access.

1. Run `npm run build:provider-spike -- openrouter`. Use `gemini` or `anthropic` for the other supported tests. Each build generates `dist/provider-spike/manifest.json` with a single allowed origin.
2. In **Plugins → Development**, import the generated manifest and run **Rhonde Kit Provider Test**. Expect the provider name, destination and fixed prompt to appear before sending.
3. Enter a key in the local panel and click **Send test request** once. Expect the key field to clear and the panel to show the HTTP status or a short failure message. A 2xx response confirms a successful request. A 401, 402, 403 or 429 confirms the iframe could read an HTTP response and the account or request still needs attention.
4. For a network failure, use the Figma developer console to distinguish a content security policy error from a CORS preflight error or an unreachable service. Record only the category and sanitized status. Keep headers, credentials and response bodies out of reports.
5. Close the test panel. For a normal smoke test, run **Rhonde Kit** from the root manifest.

Record the provider, model, date, Figma Desktop version, and observed outcome in [docs/providers.md](../../docs/providers.md). Terminal `OPTIONS` responses can help diagnose CORS, but the iframe result comes from step 3.

## Result

On 20 December 2026, the user confirmed that OpenRouter's `openrouter/free` request returned `HTTP 200 (ok)` in the Figma Desktop test panel. The key field cleared after submission. The app version was not visible in the screenshot.
