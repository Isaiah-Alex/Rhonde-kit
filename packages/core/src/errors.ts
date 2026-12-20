export const errorCodes = [
  'INVALID_MESSAGE',
  'INVALID_JSON',
  'PLAN_TOO_LARGE',
  'INVALID_PLAN',
  'NO_SELECTION',
  'MISSING_RESOURCE',
  'MISSING_FONT',
  'STALE_PREVIEW',
  'BUSY',
  'INSPECTION_FAILED',
  'RENDER_FAILED',
  'HISTORY_FAILED',
  'ROLLBACK_FAILED',
  'DISCONNECTED',
] as const;

export type AppError = {
  code: (typeof errorCodes)[number];
  message: string;
};

export function appError(code: AppError['code'], message: string): AppError {
  return { code, message };
}
