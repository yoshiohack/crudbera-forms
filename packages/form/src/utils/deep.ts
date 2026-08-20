export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  const aKeys = Object.keys(a as Record<string, unknown>);
  const bKeys = Object.keys(b as Record<string, unknown>);
  if (aKeys.length !== bKeys.length) {
    return false;
  }
  return aKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      deepEqual(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key]
      )
  );
}

export function diffDirty<T>(original: T, current: T): Partial<T> {
  if (deepEqual(original, current)) {
    return {} as Partial<T>;
  }
  if (
    original === null ||
    typeof original !== 'object' ||
    Array.isArray(original) ||
    Array.isArray(current)
  ) {
    return current as Partial<T>;
  }
  const result: Record<string, unknown> = {};
  const currentRecord = current as Record<string, unknown>;
  const originalRecord = original as Record<string, unknown>;
  for (const key of Object.keys(currentRecord)) {
    if (!(key in originalRecord)) {
      result[key] = currentRecord[key];
      continue;
    }
    if (!deepEqual(originalRecord[key], currentRecord[key])) {
      result[key] = diffDirty(originalRecord[key], currentRecord[key]);
    }
  }
  return result as Partial<T>;
}
