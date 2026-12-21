import { appError, err, readPluginMessageEnvelope } from '@rhonde-kit/core';
import type { AppError, Diagnostic, ReplyValue, Result, UiRequest } from '@rhonde-kit/core';

type Request = UiRequest extends infer T ? (T extends UiRequest ? Omit<T, 'id'> : never) : never;
type Reply = Result<ReplyValue, AppError>;
type Pending = {
  resolve: (result: Reply) => void;
  timer: number;
  stage: Request['type'];
  started: number;
  progress?: (completed: number, total: number) => void;
};

export class PluginBridge {
  private readonly pending = new Map<string, Pending>();
  private sequence = 0;
  private disposed = false;

  constructor(
    private readonly onContextChanged: () => void,
    private readonly report?: (event: Diagnostic, global: boolean) => void,
  ) {
    window.addEventListener('message', this.receive);
  }

  request(message: Request, progress?: Pending['progress']): Promise<Reply> {
    if (this.disposed)
      return Promise.resolve(err(appError('DISCONNECTED', 'The plugin window closed.')));
    const id = `ui-${++this.sequence}`;
    return new Promise((resolve) => {
      this.pending.set(id, {
        resolve,
        stage: message.type,
        started: Date.now(),
        timer: this.timeout(id),
        ...(progress ? { progress } : {}),
      });
      try {
        window.parent.postMessage({ pluginMessage: { ...message, id } }, '*');
      } catch {
        this.settle(id, err(appError('DISCONNECTED', 'Figma could not receive the request.')));
      }
    });
  }

  dispose(): void {
    this.disposed = true;
    window.removeEventListener('message', this.receive);
    for (const id of this.pending.keys())
      this.settle(id, err(appError('DISCONNECTED', 'The plugin window closed.')));
  }

  private timeout(id: string): number {
    return window.setTimeout(() => {
      this.settle(
        id,
        err(
          appError('DISCONNECTED', 'Figma timed out. Check the canvas or run log before retrying.'),
        ),
      );
    }, 60_000);
  }

  private settle(id: string, result: Reply): void {
    const request = this.pending.get(id);
    if (request) {
      window.clearTimeout(request.timer);
      this.pending.delete(id);
      request.resolve(result);
      if (!result.ok)
        this.report?.(
          {
            stage: request.stage,
            code: result.error.code,
            requestId: id,
            durationMs: Math.max(0, Date.now() - request.started),
          },
          false,
        );
    }
  }

  private readonly receive = (event: MessageEvent<unknown>): void => {
    // Desktop nests the UI in a wrapper while the top-level Figma editor sends replies.
    const fromFigmaEditor = event.source === window.top && event.origin === 'https://www.figma.com';
    if (event.source === null || (event.source !== window.parent && !fromFigmaEditor)) return;
    const message = readPluginMessageEnvelope(event.data);
    if (!message) return;
    if (message.kind === 'diagnostic') {
      const { requestId } = message.event;
      if (!requestId || this.pending.has(requestId)) this.report?.(message.event, !requestId);
    } else if (message.kind === 'context-changed') {
      this.onContextChanged();
    } else if (message.kind === 'reply') {
      this.settle(message.id, message.result);
    } else {
      const request = this.pending.get(message.id);
      if (request) {
        window.clearTimeout(request.timer);
        request.timer = this.timeout(message.id);
        request.progress?.(message.completed, message.total);
      }
    }
  };
}
