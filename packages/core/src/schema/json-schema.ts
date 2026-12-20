import { z } from 'zod';
import { planSchema } from './plan';

export function planJsonSchema() {
  return z.toJSONSchema(planSchema, { target: 'draft-2020-12', reused: 'ref' });
}
