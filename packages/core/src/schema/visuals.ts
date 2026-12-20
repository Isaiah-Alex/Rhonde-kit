import { z } from 'zod';

export const referenceSchema = z.union([
  z.strictObject({ id: z.string().min(1) }),
  z.strictObject({ name: z.string().min(1) }),
]);

const variableReference = z.strictObject({ variable: referenceSchema });
export const colorSchema = z.union([
  z.string().regex(/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i),
  variableReference,
]);
export const nonNegative = z.union([z.number().min(0), variableReference]);
export const positive = z.union([z.number().positive(), variableReference]);
const unit = z.number().min(0).max(1);
const gradientRow = z.tuple([z.number(), z.number(), z.number()]);

const paint = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('SOLID'), color: colorSchema, opacity: unit.optional() }),
  z.strictObject({
    type: z.literal('GRADIENT_LINEAR'),
    stops: z.array(z.strictObject({ position: unit, color: colorSchema })).min(2),
    transform: z.tuple([gradientRow, gradientRow]).optional(),
    opacity: unit.optional(),
  }),
]);

const stroke = z.strictObject({
  color: colorSchema,
  weight: nonNegative,
  align: z.enum(['INSIDE', 'CENTER', 'OUTSIDE']).optional(),
});

const shadow = z.strictObject({
  type: z.enum(['DROP_SHADOW', 'INNER_SHADOW']),
  color: colorSchema,
  x: z.number(),
  y: z.number(),
  blur: nonNegative,
  spread: z.number().optional(),
});

export const visualFields = {
  fills: z.array(paint).optional(),
  fillStyle: referenceSchema.optional(),
  stroke: stroke.optional(),
  shadows: z.array(shadow).optional(),
  effectStyle: referenceSchema.optional(),
  opacity: unit.optional(),
};

export type ResourceRef = z.infer<typeof referenceSchema>;
export type PlanColor = z.infer<typeof colorSchema>;
export type PlanScalar = z.infer<typeof nonNegative>;
export type PlanPaint = z.infer<typeof paint>;
export type PlanShadow = z.infer<typeof shadow>;
