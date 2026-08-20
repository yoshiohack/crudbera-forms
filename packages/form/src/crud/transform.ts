import { clone } from '../utils/path';

export function emptyToNull(value: unknown): unknown {
  if (typeof value === 'number' && Number.isNaN(value)) {
    return null;
  }
  return value;
}

export function transformValues<T>(transform: ((values: T) => T) | undefined, values: T): T {
  const cloned = clone(values);
  if (!transform) {
    return cloned;
  }
  return transform(cloned);
}

export function defaultTransform<T>(values: T): T {
  const result = clone(values);
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      return node.map(walk);
    }
    if (node && typeof node === 'object') {
      const record = node as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        record[key] = walk(record[key]);
      }
      return record;
    }
    return emptyToNull(node);
  };
  return walk(result) as T;
}
