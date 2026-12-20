const prompt = 'Reply with OK.';
const messages = [{ role: 'user', content: prompt }];

type Provider = {
  label: string;
  endpoint: string;
  model: string;
  costNote: string;
  headers: (key: string) => Record<string, string>;
  body: (model: string) => object;
};

export const spikeProviders = {
  openrouter: {
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openrouter/free',
    costNote: 'Uses OpenRouter’s free model router.',
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    body: (model) => ({ model, messages, max_tokens: 32 }),
  },
  gemini: {
    label: 'Gemini',
    endpoint:
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
    model: 'gemini-3.8-flash',
    costNote: 'Use a free-tier project. Gemini may charge if your project has billing enabled.',
    headers: (key) => ({ 'x-goog-api-key': key }),
    body: () => ({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 32 },
    }),
  },
  anthropic: {
    label: 'Anthropic',
    endpoint: 'https://api.anthropic.com/v1/messages',
    model: 'claude-haiku-5-5',
    costNote:
      'This request can incur an API charge. Use a workspace that permits browser requests.',
    headers: (key) => ({
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    }),
    body: (model) => ({ model, messages, max_tokens: 32 }),
  },
} satisfies Record<string, Provider>;

export type SpikeProviderId = keyof typeof spikeProviders;
