import { z } from 'zod';
import { inspectionSchema, inspectionScopeSchema } from '../context/inspection';
import { diagnosticSchema } from '../diagnostics';
import { errorCodes } from '../errors';

const id = z.string().min(1).max(128);
const runId = z.string().min(1).max(128);
const count = z.number().int().nonnegative();
const request = z.strictObject({ id });

const uiRequestSchema = z.discriminatedUnion('type', [
  request.extend({ type: z.literal('inspect'), scope: inspectionScopeSchema }),
  request.extend({ type: z.literal('prepare'), plan: z.unknown() }),
  request.extend({ type: z.literal('render'), previewId: id }),
  request.extend({ type: z.literal('history') }),
  request.extend({ type: z.literal('preview-undo'), runId }),
  request.extend({ type: z.literal('undo'), previewId: id }),
]);

export const runRecordSchema = z.strictObject({
  id: runId,
  at: z.string(),
  pageId: z.string(),
  status: z.enum(['created', 'failed', 'undone', 'partial']),
  nodeCount: count,
  createdIds: z.array(z.string()),
  warnings: z.array(z.string()),
});
export const runHistorySchema = z.array(runRecordSchema);

const replyValue = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('inspection'), inspection: inspectionSchema }),
  z.strictObject({
    type: z.literal('preview'),
    previewId: id,
    nodes: z.array(
      z.strictObject({
        key: z.string(),
        name: z.string(),
        type: z.string(),
        parent: z.string().optional(),
      }),
    ),
    reused: z.array(z.string()),
    warnings: z.array(z.string()),
  }),
  z.strictObject({ type: z.literal('run'), run: runRecordSchema }),
  z.strictObject({ type: z.literal('history'), runs: runHistorySchema }),
  z.strictObject({ type: z.literal('undo-preview'), previewId: id, names: z.array(z.string()) }),
]);
const outcome = z.discriminatedUnion('ok', [
  z.strictObject({ ok: z.literal(true), value: replyValue }),
  z.strictObject({
    ok: z.literal(false),
    error: z.strictObject({ code: z.enum(errorCodes), message: z.string() }),
  }),
]);
const pluginMessageSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('reply'), id, result: outcome }),
  z.strictObject({ kind: z.literal('progress'), id, completed: count, total: count }),
  z.strictObject({ kind: z.literal('context-changed') }),
  z.strictObject({ kind: z.literal('diagnostic'), event: diagnosticSchema }),
]);

export type UiRequest = z.infer<typeof uiRequestSchema>;
export type PluginMessage = z.infer<typeof pluginMessageSchema>;
export type ReplyValue = z.infer<typeof replyValue>;
export type RunRecord = z.infer<typeof runRecordSchema>;
export type Preview = Extract<ReplyValue, { type: 'preview' }>;

export function readUiRequest(input: unknown): UiRequest | undefined {
  const parsed = uiRequestSchema.safeParse(input);
  return parsed.success ? parsed.data : undefined;
}

export function readPluginMessage(input: unknown): PluginMessage | undefined {
  const parsed = pluginMessageSchema.safeParse(input);
  return parsed.success ? parsed.data : undefined;
}

export function readPluginMessageEnvelope(input: unknown): PluginMessage | undefined {
  if (typeof input !== 'object' || input === null || !('pluginMessage' in input)) return;
  return readPluginMessage(input.pluginMessage);
}
