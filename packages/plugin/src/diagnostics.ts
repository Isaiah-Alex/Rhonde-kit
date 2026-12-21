import { unexpected } from '@rhonde-kit/core';
import type { Diagnostic, PluginMessage } from '@rhonde-kit/core';

export function reportFailure(
  error: unknown,
  requestId?: string,
  stage: Diagnostic['stage'] = 'plugin',
): void {
  const event = unexpected(stage, error);
  if (requestId && /^ui-[0-9]{1,12}$/.test(requestId)) event.requestId = requestId;
  try {
    figma.ui.postMessage({ kind: 'diagnostic', event } satisfies PluginMessage);
  } catch {
    // The UI may be unavailable during startup or close. Never echo the exception.
    try {
      figma.notify('Rhonde Kit could not finish. Reopen the plugin and try again.', {
        error: true,
      });
    } catch {
      return;
    }
  }
}

// The sandbox exposes Figma callbacks, not the iframe's window error events.
export function guardPlugin(action: () => void): () => void {
  return () => {
    try {
      action();
    } catch (error) {
      reportFailure(error);
    }
  };
}
