import { z } from 'zod';
import { errorCodes } from './errors';

const names = z.enum([
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'ReferenceError',
  'Unknown',
]);
const location =
  /(?:^|[/ (])(App\.svelte|main\.ts|router\.ts|bridge\.ts|code\.js|ui\.html):(\d{1,7})(?::\d+)?\)?$/;
export const diagnosticSchema = z.strictObject({
  stage: z.enum([
    'ui',
    'plugin',
    'copy',
    'extract',
    'validate',
    'prepare',
    'render',
    'inspect',
    'history',
    'preview-undo',
    'undo',
  ]),
  code: z.enum([...errorCodes, 'UNEXPECTED', 'COPY_FAILED']),
  requestId: z
    .string()
    .regex(/^ui-[0-9]{1,12}$/)
    .optional(),
  durationMs: z.number().int().nonnegative().optional(),
  name: names.optional(),
  locations: z
    .array(
      z.string().regex(/^(App\.svelte|main\.ts|router\.ts|bridge\.ts|code\.js|ui\.html):\d{1,7}$/),
    )
    .max(4)
    .optional(),
});
export type Diagnostic = z.infer<typeof diagnosticSchema>;

export function unexpected(stage: Diagnostic['stage'], error: unknown): Diagnostic {
  const event: Diagnostic = { stage, code: 'UNEXPECTED', name: 'Unknown' };
  // Thrown values can have hostile accessors. Never retain the message or raw stack.
  try {
    if (typeof error === 'object' && error !== null) {
      if ('name' in error) {
        const parsed = names.safeParse(error.name);
        if (parsed.success) event.name = parsed.data;
      }
      if ('stack' in error && typeof error.stack === 'string') {
        const frames: string[] = [];
        for (const line of error.stack.slice(0, 4096).split('\n').slice(1)) {
          const match = location.exec(line.trim());
          if (match) frames.push(`${match[1]}:${match[2]}`);
          if (frames.length === 4) break;
        }
        if (frames.length) event.locations = frames;
      }
    }
  } catch {
    return event;
  }
  return event;
}

export class DiagnosticLog {
  private readonly events: Diagnostic[] = [];
  record(event: Diagnostic): void {
    const parsed = diagnosticSchema.safeParse(event);
    if (!parsed.success) return;
    this.events.push(parsed.data);
    if (this.events.length > 30) this.events.shift();
  }
  export(): string {
    return JSON.stringify(this.events, null, 2);
  }
}
