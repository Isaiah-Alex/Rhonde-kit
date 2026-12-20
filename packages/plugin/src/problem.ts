import { appError } from '@rhonde-kit/core';
import type { AppError } from '@rhonde-kit/core';

export class PluginProblem extends Error {
  readonly detail: AppError;

  constructor(code: AppError['code'], message: string) {
    super(message);
    this.detail = appError(code, message);
  }
}
