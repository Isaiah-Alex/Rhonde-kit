import { err, ok } from '../result';
import type { Result } from '../result';
import { planSchema } from '../schema/plan';
import type { Plan, PlanNode } from '../schema/plan';
import { maxPlanDepth, maxPlanNodes } from './limits';

export type ValidationError = { code: string; path: string; message: string; hint?: string };
export type ValidPlan = Plan;

function pointer(path: PropertyKey[]): string {
  return path.map((key) => '/' + String(key).replaceAll('~', '~0').replaceAll('/', '~1')).join('');
}

function validateAncestors(
  node: PlanNode,
  byKey: ReadonlyMap<string, PlanNode>,
): string | undefined {
  const seen = new Set([node.key]);
  let parentKey = node.parent;
  while (parentKey !== undefined) {
    if (seen.has(parentKey)) return 'Parent links form a cycle.';
    seen.add(parentKey);
    if (seen.size > maxPlanDepth) return `Keep plan nodes within ${maxPlanDepth} nesting levels.`;
    parentKey = byKey.get(parentKey)?.parent;
  }
}

function validateLayout(node: PlanNode, parent: PlanNode | undefined, report: Reporter): void {
  const parentLayout = parent?.type === 'FRAME' && parent.layout !== undefined;
  if (node.absolute && !parentLayout)
    report('absolute', 'Absolute placement requires an Auto Layout parent.');
  if (parentLayout && !node.absolute && (node.x !== undefined || node.y !== undefined)) {
    report(
      'absolute',
      'Remove x and y for an in-flow child. For an overlay, set absolute to true.',
    );
  }
  for (const axis of ['width', 'height'] as const) {
    const field = `${axis}Mode` as const;
    const mode = node[field];
    if (mode === 'FILL' && (!parentLayout || node.absolute)) {
      report(field, 'Fill requires an in-flow child of an Auto Layout frame.');
    }
    if (mode === 'FILL' && parent?.[field] === 'HUG') {
      report(field, 'A child cannot fill an axis that its parent hugs.');
    }
    if (mode === 'HUG' && !(node.type === 'TEXT' || (node.type === 'FRAME' && node.layout))) {
      report(field, 'Hug requires text or an Auto Layout frame.');
    }
    if (node[axis] !== undefined && mode && mode !== 'FIXED') {
      report(axis, `Omit ${axis} when ${field} is ${mode}. Use FIXED to keep an explicit ${axis}.`);
    }
  }
}

type Reporter = (field: string, message: string, code?: string) => void;

export function validatePlan(input: unknown): Result<ValidPlan, ValidationError[]> {
  if (
    typeof input === 'object' &&
    input !== null &&
    'nodes' in input &&
    Array.isArray(input.nodes) &&
    input.nodes.length > maxPlanNodes
  ) {
    return err([
      { code: 'too_big', path: '/nodes', message: `Use at most ${maxPlanNodes} planned layers.` },
    ]);
  }
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) {
    return err(
      parsed.error.issues.flatMap<ValidationError>((issue) => {
        if (issue.code === 'unrecognized_keys') {
          return issue.keys.map((key) => ({
            code: issue.code,
            path: pointer([...issue.path, key]),
            message: `Unknown or unsupported field: ${key}.`,
          }));
        }
        return [{ code: issue.code, path: pointer(issue.path), message: issue.message }];
      }),
    );
  }

  const errors: ValidationError[] = [];
  const byKey = new Map<string, PlanNode>();
  parsed.data.nodes.forEach((node, index) => {
    if (byKey.has(node.key))
      errors.push({
        path: `/nodes/${index}/key`,
        code: 'duplicate_key',
        message: 'Use a unique node key.',
      });
    else byKey.set(node.key, node);
  });

  parsed.data.nodes.forEach((node, index) => {
    const report: Reporter = (field, message, code = 'invalid_combination') =>
      errors.push({ path: `/nodes/${index}/${field}`, code, message });
    const parent = node.parent === undefined ? undefined : byKey.get(node.parent);
    if (node.parent !== undefined && !parent)
      report('parent', 'The parent key is missing from this plan.', 'missing_reference');
    if (parent && parent.type !== 'FRAME')
      report('parent', 'Only frames can contain plan children.');
    const ancestryError = validateAncestors(node, byKey);
    if (ancestryError) report('parent', ancestryError, 'invalid_tree');
    validateLayout(node, parent, report);
    if ('fills' in node && node.fills && node.fillStyle)
      report('fills', 'Choose fills or an existing fill style.');
    if ('shadows' in node && node.shadows && node.effectStyle)
      report('shadows', 'Choose shadows or an existing effect style.');
    if (node.type === 'TEXT' && node.textStyle && (node.font || node.fontSize !== undefined)) {
      report('textStyle', 'Choose an existing text style or explicit typography.');
    }
  });
  return errors.length ? err(errors) : ok(parsed.data);
}
