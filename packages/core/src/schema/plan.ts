import { z } from 'zod';
import { maxPlanNodes } from '../validate/limits';
import { nonNegative, positive, referenceSchema, visualFields } from './visuals';

const key = z.string().min(1);
const font = z.strictObject({ family: z.string().min(1), style: z.string().min(1) });
const padding = z.strictObject({
  top: nonNegative.optional(),
  right: nonNegative.optional(),
  bottom: nonNegative.optional(),
  left: nonNegative.optional(),
});
const layout = z.strictObject({
  direction: z.enum(['HORIZONTAL', 'VERTICAL']),
  gap: nonNegative.optional(),
  padding: padding.optional(),
  justify: z.enum(['MIN', 'CENTER', 'MAX', 'SPACE_BETWEEN']).optional(),
  align: z.enum(['MIN', 'CENTER', 'MAX']).optional(),
});
const sizeMode = z.enum(['FIXED', 'HUG', 'FILL']);
const geometry = {
  key,
  name: z.string().min(1),
  parent: key.optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: positive.optional(),
  height: positive.optional(),
  widthMode: sizeMode.optional(),
  heightMode: sizeMode.optional(),
  absolute: z.boolean().optional(),
  visible: z.boolean().optional(),
};
const override = z.strictObject({
  name: z.string().min(1),
  value: z.union([z.string(), z.boolean()]),
});
const edit = z.strictObject({
  targetId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  visible: z.boolean().optional(),
  text: z.string().optional(),
});

const nodeSchema = z.discriminatedUnion('type', [
  z.strictObject({
    ...geometry,
    ...visualFields,
    type: z.literal('FRAME'),
    layout: layout.optional(),
    radius: nonNegative.optional(),
    clip: z.boolean().optional(),
  }),
  z.strictObject({
    ...geometry,
    ...visualFields,
    type: z.literal('TEXT'),
    text: z.string(),
    font: font.optional(),
    fontSize: positive.optional(),
    textStyle: referenceSchema.optional(),
  }),
  z.strictObject({
    ...geometry,
    ...visualFields,
    type: z.literal('RECTANGLE'),
    radius: nonNegative.optional(),
  }),
  z.strictObject({ ...geometry, ...visualFields, type: z.literal('ELLIPSE') }),
  z.strictObject({
    ...geometry,
    type: z.literal('INSTANCE'),
    component: referenceSchema,
    properties: z.array(override).optional(),
  }),
  z.strictObject({
    ...geometry,
    type: z.literal('COPY'),
    source: referenceSchema,
    edits: z.array(edit).optional(),
  }),
]);

export const planSchema = z.strictObject({
  version: z.literal(1),
  nodes: z.array(nodeSchema).min(1).max(maxPlanNodes),
});

export type Plan = z.infer<typeof planSchema>;
export type PlanNode = Plan['nodes'][number];
