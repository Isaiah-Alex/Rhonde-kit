# Product

> **Read when:** you need to know what is in or out of scope.
> **Related:** [architecture.md](architecture.md), [roadmap.md](roadmap.md)

Rhonde Kit is a Figma plugin. A designer describes what they want. An AI (or the designer, by pasting JSON) produces a structured plan. Rhonde Kit validates the plan, shows a preview, and on approval creates native Figma layers, components, variables, styles and prototype links.

## Modes
| Mode | What it does |
| --- | --- |
| Generate | New screens that reuse the file's existing design system |
| Create from scratch | Starts from a brief: tokens first, then components and variants, then screens |
| Edit | Changes or duplicates existing frames from instructions |
| Prototype | Separate action. Adds click-through reactions between chosen screens |
| Inspect | Exports a file's structure and design system as JSON context |

## AI access
| Option | Cost to user | Phase |
| --- | --- | --- |
| Copy and paste to any chat app | Free | 1 |
| Free provider keys (Google AI Studio, OpenRouter free models, OpenCode) | Free with limits | 2 |
| Paid API keys (OpenAI, Anthropic, others) | Pay per use | 2 |
| Sign in with ChatGPT through the companion app | Eligible paid plan | 4 |
| Local models (Ollama, LM Studio) | Free | 4 |

Claude Free, Pro and Max logins are not used. Claude is offered by API key or copy and paste.

## Principles
1. Local first. Inspection, validation, preview and rendering work offline. Only AI calls use the network.
2. The designer approves before anything is created.
3. Output is native and editable: Auto Layout, components, variables, styles.
4. The user owns their keys and data. No account is needed in version 1.
5. Functionality before polish.

## Non-goals (version 1)
User accounts, cloud database, billing, team sync, screenshot-based QA, accessibility audit, image generation.

## Success for version 1
From an empty Figma file, a user with only a free chat account can produce tokens, components and two linked screens. A user with a provider key can do the same without leaving Figma.
