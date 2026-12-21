import { appError, err, ok, readUiRequest, validatePlan } from '@rhonde-kit/core';
import type {
  AppError,
  PluginMessage,
  ReplyValue,
  Result,
  RunRecord,
  UiRequest,
  ValidPlan,
} from '@rhonde-kit/core';
import { guardPlugin, reportFailure } from './diagnostics';
import { CreatedLayers } from './history/ownership';
import { removeUndoTargets, undoSignature, undoTargets } from './history/rollback';
import { RunLog } from './history/run-log';
import { inspectDocument } from './inspect/selection';
import { PluginProblem } from './problem';
import { preparePlan } from './render/preflight';
import { renderPlan } from './render/render-plan';

type PreparedPreview = { id: string; revision: number; plan: ValidPlan };
type UndoPreview = { id: string; run: RunRecord; signature: string; revision: number };
type Response = Result<ReplyValue, AppError>;

function messageId(input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null || !('id' in input)) return;
  const { id } = input;
  return typeof id === 'string' && id.length > 0 && id.length <= 128 ? id : undefined;
}

const messages = {
  stale: 'The page or selection changed. Review the plan again.',
  invalid: 'This plan did not pass validation. Check it again in Create.',
  busy: 'Wait for the current Figma operation to finish.',
};

export function attachRouter(): void {
  const history = new RunLog();
  let sequence = 0;
  let revision = 0;
  let preview: PreparedPreview | undefined;
  let undoPreview: UndoPreview | undefined;
  let currentRun: CreatedLayers | undefined;
  let busy = false;
  let closed = false;

  function post(message: PluginMessage): void {
    if (!closed) figma.ui.postMessage(message);
  }

  function invalidate(): void {
    revision++;
    preview = undefined;
    undoPreview = undefined;
    post({ kind: 'context-changed' });
  }

  function ensureCurrent(expected: number): void {
    if (expected !== revision || closed) throw new PluginProblem('STALE_PREVIEW', messages.stale);
  }

  async function create(requestId: string, approved: PreparedPreview): Promise<Response> {
    const page = figma.currentPage;
    const ready = await preparePlan(approved.plan);
    ensureCurrent(approved.revision);
    const at = new Date().toISOString();
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${++sequence}`;
    const created = new CreatedLayers(id);
    currentRun = created;
    const base = { id, at, pageId: page.id };
    let warnings: string[];
    try {
      warnings = await renderPlan(ready, page, created, (completed, total) => {
        post({ kind: 'progress', id: requestId, completed, total });
      });
      figma.commitUndo();
    } catch (error) {
      const remaining = created.rollback();
      if (!(error instanceof PluginProblem)) reportFailure(error, requestId, 'render');
      const problem =
        error instanceof PluginProblem
          ? error.detail
          : appError('RENDER_FAILED', 'Figma could not create these layers.');
      await history.record({
        ...base,
        status: 'failed',
        nodeCount: created.allIds().length,
        createdIds: remaining.length ? created.allIds() : [],
        warnings: remaining.length ? ['Some generated layers could not be removed safely.'] : [],
      });
      const cleanup = remaining.length
        ? ' Review the run log for layers that still need attention.'
        : '';
      return err({ ...problem, message: problem.message + cleanup });
    } finally {
      currentRun = undefined;
    }
    const ids = created.allIds();
    const run = await history.record({
      ...base,
      status: 'created',
      nodeCount: ids.length,
      createdIds: ids,
      warnings,
    });
    return ok({ type: 'run', run });
  }

  async function undo(approved: UndoPreview): Promise<Response> {
    const targets = await undoTargets(approved.run, figma.currentPage);
    ensureCurrent(approved.revision);
    const removed = removeUndoTargets(targets, approved.signature);
    if (!removed.size)
      return err(
        appError(
          'ROLLBACK_FAILED',
          'The generated layers could not be removed. Check whether they are locked.',
        ),
      );
    figma.commitUndo();
    const createdIds = approved.run.createdIds.filter((id) => !removed.has(id));
    const run = await history.record({
      ...approved.run,
      createdIds,
      status: createdIds.length ? 'partial' : 'undone',
      warnings: createdIds.length
        ? ['Some layers were left in place because they could not be removed safely.']
        : [],
    });
    return ok({ type: 'run', run });
  }

  async function dispatch(request: UiRequest): Promise<Response> {
    switch (request.type) {
      case 'inspect':
        try {
          return ok({ type: 'inspection', inspection: await inspectDocument(request.scope) });
        } catch (error) {
          if (error instanceof PluginProblem) throw error;
          reportFailure(error, request.id, 'inspect');
          return err(
            appError(
              'INSPECTION_FAILED',
              'Figma could not inspect this scope. Try a smaller selection.',
            ),
          );
        }
      case 'prepare': {
        if (busy) return err(appError('BUSY', messages.busy));
        preview = undefined;
        const expected = revision;
        const plan = validatePlan(request.plan);
        if (!plan.ok) return err(appError('INVALID_PLAN', messages.invalid));
        const id = `preview-${++sequence}`;
        const prepared = await preparePlan(plan.value);
        ensureCurrent(expected);
        if (id !== `preview-${sequence}`)
          return err(appError('STALE_PREVIEW', 'A newer preview has replaced this one.'));
        preview = { id, revision: expected, plan: plan.value };
        const nodes = prepared.nodes.map(({ node: { spec } }) => {
          const { key, name, type, parent } = spec;
          return { key, name, type, ...(parent ? { parent } : {}) };
        });
        return ok({
          type: 'preview',
          previewId: id,
          nodes,
          reused: prepared.reused,
          warnings: prepared.warnings,
        });
      }
      case 'render': {
        if (busy) return err(appError('BUSY', messages.busy));
        if (!preview || preview.id !== request.previewId)
          return err(appError('STALE_PREVIEW', messages.stale));
        const approved = preview;
        preview = undefined;
        busy = true;
        try {
          return await create(request.id, approved);
        } finally {
          busy = false;
        }
      }
      case 'history':
        return ok({ type: 'history', runs: await history.list() });
      case 'preview-undo': {
        if (busy) return err(appError('BUSY', messages.busy));
        undoPreview = undefined;
        const expected = revision;
        const run = (await history.list()).find((item) => item.id === request.runId);
        if (!run) return err(appError('HISTORY_FAILED', 'That run could not be found.'));
        const targets = await undoTargets(run, figma.currentPage);
        ensureCurrent(expected);
        if (!targets.length)
          return err(
            appError(
              'ROLLBACK_FAILED',
              'There are no safely removable generated layers on this page.',
            ),
          );
        const id = `undo-${++sequence}`;
        undoPreview = { id, run, signature: undoSignature(targets), revision: expected };
        return ok({
          type: 'undo-preview',
          previewId: id,
          names: targets.map(({ node }) => node.name),
        });
      }
      case 'undo': {
        if (busy) return err(appError('BUSY', messages.busy));
        if (!undoPreview || request.previewId !== undoPreview.id)
          return err(appError('STALE_PREVIEW', messages.stale));
        const approved = undoPreview;
        undoPreview = undefined;
        busy = true;
        try {
          return await undo(approved);
        } finally {
          busy = false;
        }
      }
    }
  }

  figma.on('selectionchange', guardPlugin(invalidate));
  figma.on('currentpagechange', guardPlugin(invalidate));
  figma.on(
    'close',
    guardPlugin(() => {
      closed = true;
      currentRun?.rollback();
    }),
  );

  async function handle(input: unknown): Promise<void> {
    const id = messageId(input);
    if (!id) return;
    try {
      const request = readUiRequest(input);
      const result = request
        ? await dispatch(request)
        : err(appError('INVALID_MESSAGE', 'The plugin received an unsupported request.'));
      post({ kind: 'reply', id, result });
    } catch (error) {
      if (!(error instanceof PluginProblem)) reportFailure(error, id);
      const result = err(
        error instanceof PluginProblem
          ? error.detail
          : appError('INVALID_MESSAGE', 'Figma could not finish the request. Try again.'),
      );
      post({ kind: 'reply', id, result });
    }
  }

  figma.ui.onmessage = (input: unknown): void => {
    void handle(input).catch((error: unknown) => reportFailure(error));
  };
}
