import type { PlanColor, PlanPaint, PlanScalar, PlanShadow } from '@rhonde-kit/core';
import { PluginProblem } from '../problem';
import { refKey } from './resources';

export class Values {
  constructor(
    private readonly variables: ReadonlyMap<string, Variable>,
    private readonly consumer: SceneNode,
  ) {}

  private resolve(input: { variable: Parameters<typeof refKey>[0] }): VariableValue {
    const variable = this.variables.get(refKey(input.variable));
    if (!variable)
      throw new PluginProblem('MISSING_RESOURCE', 'A referenced variable is unavailable.');
    return variable.resolveForConsumer(this.consumer).value;
  }

  number(input: PlanScalar, minimum = 0, exclusive = false): number {
    const value = typeof input === 'number' ? input : this.resolve(input);
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < minimum ||
      (exclusive && value === minimum)
    ) {
      throw new PluginProblem(
        'INVALID_PLAN',
        'A numeric variable does not fit the target property.',
      );
    }
    return value;
  }

  color(input: PlanColor): RGBA {
    if (typeof input === 'string') {
      const hex = input.slice(1);
      const value = (start: number): number => parseInt(hex.slice(start, start + 2), 16) / 255;
      return { r: value(0), g: value(2), b: value(4), a: hex.length === 8 ? value(6) : 1 };
    }
    const value = this.resolve(input);
    if (typeof value !== 'object' || !('r' in value)) {
      throw new PluginProblem(
        'INVALID_PLAN',
        'A color variable could not be resolved in the destination.',
      );
    }
    return { ...value, a: 'a' in value ? value.a : 1 };
  }

  solid(input: PlanColor, opacity = 1): SolidPaint {
    const { r, g, b, a } = this.color(input);
    return { type: 'SOLID', color: { r, g, b }, opacity: opacity * a };
  }

  paint(input: PlanPaint): Paint {
    if (input.type === 'SOLID') return this.solid(input.color, input.opacity);
    return {
      type: input.type,
      opacity: input.opacity ?? 1,
      gradientTransform: input.transform ?? [
        [1, 0, 0],
        [0, 1, 0],
      ],
      gradientStops: input.stops.map((stop) => ({
        position: stop.position,
        color: this.color(stop.color),
      })),
    };
  }

  shadow(input: PlanShadow): Effect {
    return {
      type: input.type,
      color: this.color(input.color),
      offset: { x: input.x, y: input.y },
      radius: this.number(input.blur),
      spread: input.spread ?? 0,
      blendMode: 'NORMAL',
      visible: true,
    };
  }
}
