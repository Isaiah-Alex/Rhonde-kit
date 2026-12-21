export { appError } from './errors';
export type { AppError } from './errors';
export { err, ok } from './result';
export type { Result } from './result';
export { planJsonSchema } from './schema/json-schema';
export type { Plan, PlanNode } from './schema/plan';
export type { PlanColor, PlanPaint, PlanScalar, PlanShadow, ResourceRef } from './schema/visuals';
export { validatePlan } from './validate/validate-plan';
export type { ValidPlan, ValidationError } from './validate/validate-plan';
export { maxPlanDepth, maxPlanNodes, maxReplyLength } from './validate/limits';
export { extractJson } from './parse/extract-json';
export { buildPrompt, buildRepairPrompt } from './prompts/build-prompt';
export type {
  Detail,
  Inspection,
  InspectionScope,
  LayerInfo,
  ResourceInfo,
} from './context/inspection';
export { readPluginMessageEnvelope, readUiRequest, runHistorySchema } from './messages/protocol';
export type { PluginMessage, Preview, ReplyValue, RunRecord, UiRequest } from './messages/protocol';
export { DiagnosticLog, unexpected } from './diagnostics';
export type { Diagnostic } from './diagnostics';
export { fontIdentity } from './font-match';
