import { appError } from '../errors';
import type { AppError } from '../errors';
import { err, ok } from '../result';
import type { Result } from '../result';
import { maxReplyLength } from '../validate/limits';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(text: string): Result<unknown, undefined> {
  try {
    const value: unknown = JSON.parse(text);
    return ok(value);
  } catch {
    return err(undefined);
  }
}

function* objectCandidates(text: string): Generator<string> {
  let start = 0;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
    } else if (character === '{') {
      if (depth === 0) start = index;
      depth++;
    } else if (depth > 0 && character === '"') {
      inString = true;
    } else if (depth > 0 && character === '}') {
      depth--;
      if (depth === 0) yield text.slice(start, index + 1);
    }
  }
}

export function extractJson(reply: string): Result<Record<string, unknown>, AppError> {
  if (reply.length > maxReplyLength) {
    return err(appError('PLAN_TOO_LARGE', 'The reply is too long. Ask for one screen per reply.'));
  }
  const direct = parseJson(reply.replace(/^\uFEFF/, '').trim());
  if (direct.ok) {
    return isObject(direct.value)
      ? ok(direct.value)
      : err(appError('INVALID_JSON', 'Paste a JSON object.'));
  }

  let found: Record<string, unknown> | undefined;
  for (const candidate of objectCandidates(reply)) {
    const parsed = parseJson(candidate);
    if (!parsed.ok || !isObject(parsed.value)) continue;
    if (found)
      return err(
        appError('INVALID_JSON', 'The reply contains multiple JSON objects. Paste one plan.'),
      );
    found = parsed.value;
  }

  return found
    ? ok(found)
    : err(
        appError(
          'INVALID_JSON',
          'No complete JSON object was found. Ask for the full plan and paste it again.',
        ),
      );
}
