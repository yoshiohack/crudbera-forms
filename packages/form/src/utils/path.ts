export function getPath<T>(obj: T, path: string): unknown {
  if (path === '') {
    return obj;
  }
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) {
      return undefined;
    }
    return (acc as Record<string, unknown>)[key];
  }, obj as unknown);
}

export function setPath<T>(obj: T, path: string, value: unknown): void {
  if (path === '') {
    return;
  }
  const keys = path.split('.');
  let cursor = obj as unknown as Record<string, unknown>;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i]!;
    const next = cursor[key];
    if (next === null || next === undefined) {
      const isArrayIndex = /^\d+$/.test(keys[i + 1]!);
      cursor[key] = isArrayIndex ? [] : {};
    }
    cursor = cursor[key] as Record<string, unknown>;
  }
  cursor[keys[keys.length - 1]!] = value;
}

export function clone<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return new Date(value.getTime()) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => clone(item)) as unknown as T;
  }
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    result[key] = clone(item);
  }
  return result as T;
}
