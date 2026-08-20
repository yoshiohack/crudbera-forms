import type { FormErrors } from '../types';

export interface Http422Error extends Error {
  status?: number;
  statusCode?: number;
  data?: unknown;
  errors?: FormErrors;
}

export function isHttp422(error: unknown): error is Http422Error {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const status = (error as { status?: number; statusCode?: number }).status;
  const statusCode = (error as { status?: number; statusCode?: number }).statusCode;
  return status === 422 || statusCode === 422;
}

export function isConflictError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const status = (error as { status?: number; statusCode?: number }).status;
  const statusCode = (error as { status?: number; statusCode?: number }).statusCode;
  return status === 409 || statusCode === 409;
}

export function createHttp422Error(message: string, errors: FormErrors): Http422Error {
  const error = new Error(message) as Http422Error;
  error.status = 422;
  error.errors = errors;
  return error;
}

function flattenErrors(
  value: unknown,
  prefix: string,
  result: FormErrors
): void {
  if (!value || typeof value !== 'object') {
    return;
  }
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(item)) {
      if (typeof item[0] === 'string') {
        result[fullPath] = item[0];
      }
      continue;
    }
    if (typeof item === 'string') {
      result[fullPath] = item;
      continue;
    }
    if (item && typeof item === 'object') {
      flattenErrors(item, fullPath, result);
    }
  }
}

export function normalizeHttpErrors(payload: unknown): FormErrors {
  if (!payload || typeof payload !== 'object') {
    return {};
  }
  const record = payload as Record<string, unknown>;
  const source = record.errors ?? record.fields ?? record.fieldErrors;
  if (!source || typeof source !== 'object') {
    return {};
  }
  const result: FormErrors = {};
  flattenErrors(source, '', result);
  return result;
}

export function errorsFromHttpError(error: unknown): FormErrors {
  if (error && typeof error === 'object') {
    const candidate = error as { errors?: FormErrors; data?: unknown };
    if (candidate.errors) {
      return candidate.errors;
    }
    return normalizeHttpErrors(candidate.data);
  }
  return {};
}
