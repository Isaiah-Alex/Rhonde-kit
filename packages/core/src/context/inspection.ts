import { z } from 'zod';

const entry = z.strictObject({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  details: z.record(z.string(), z.json()),
});

export const inspectionScopeSchema = z.enum(['selection', 'page', 'design-system']);
export const inspectionSchema = z.strictObject({
  pageId: z.string(),
  scope: inspectionScopeSchema,
  layers: z.array(entry.extend({ parentId: z.string().nullable() })),
  resources: z.array(entry),
  truncated: z.boolean(),
});

export type Inspection = z.infer<typeof inspectionSchema>;
export type InspectionScope = z.infer<typeof inspectionScopeSchema>;
export type LayerInfo = Inspection['layers'][number];
export type ResourceInfo = Inspection['resources'][number];
export type Detail = ResourceInfo['details'];
