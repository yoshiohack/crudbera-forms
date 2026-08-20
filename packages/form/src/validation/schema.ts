import type { StandardSchemaV1 } from '@standard-schema/spec';
import type { FormErrors } from '../types';

export interface ValidationResult {
  success: boolean;
  errors: FormErrors;
  data?: unknown;
}

export function issuePathToString(
  path: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined
): string {
  if (!path || path.length === 0) {
    return '';
  }
  return path
    .map((segment) => {
      if (typeof segment === 'object' && segment !== null && 'key' in segment) {
        return String(segment.key);
      }
      return String(segment);
    })
    .join('.');
}

export async function validateSchema<T>(
  schema: StandardSchemaV1<T> | undefined,
  values: unknown,
  scope?: Set<string>
): Promise<ValidationResult> {
  if (!schema) {
    return { success: true, errors: {} };
  }
  let result = schema['~standard'].validate(values);
  if (result instanceof Promise) {
    result = await result;
  }
  if ('value' in result) {
    return { success: true, errors: {}, data: result.value };
  }
  const errors: FormErrors = {};
  for (const issue of result.issues) {
    const path = issuePathToString(issue.path);
    if (scope && path && !scope.has(path)) {
      continue;
    }
    if (path && !(path in errors)) {
      errors[path] = issue.message;
    }
  }
  return { success: false, errors };
}
