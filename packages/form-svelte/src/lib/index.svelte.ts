import {
  createForm,
  type FieldPath,
  type FieldPathValue,
  type FormConfig,
  type FormErrors,
  type FormInstance
} from '@crudbera/form';

function getPath(source: unknown, path: string): unknown {
  if (path === '') {
    return source;
  }
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) {
      return undefined;
    }
    return (acc as Record<string, unknown>)[key];
  }, source);
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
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
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
  );
}

export interface RuneField<V> {
  readonly name: string;
  value: V;
  readonly error: string | undefined;
  readonly isDirty: boolean;
  readonly isTouched: boolean;
  readonly isValid: boolean;
}

export interface RuneFormState {
  readonly isDirty: boolean;
  readonly isValid: boolean;
  readonly isValidating: boolean;
  readonly isSubmitting: boolean;
  readonly isLoading: boolean;
  readonly submitCount: number;
}

export interface CreateFormRuneResult<T> {
  form: FormInstance<T>;
  readonly values: T;
  readonly errors: FormErrors;
  readonly formState: RuneFormState;
  field<P extends FieldPath<T>>(path: P): RuneField<FieldPathValue<T, P>>;
  register<P extends FieldPath<T>>(path: P): RuneField<FieldPathValue<T, P>>;
  submit(): Promise<T | undefined>;
  reset(): void;
  destroy(): void;
}

export function createFormRune<T>(options: FormConfig<T>): CreateFormRuneResult<T> {
  const form = createForm<T>(options);

  let values = $state<T>(form.getValues());
  let errors = $state<FormErrors>(form.errors);
  let isDirty = $state(form.isDirty);
  let isValid = $state(form.isValid);
  let isValidating = $state(form.isValidating);
  let isSubmitting = $state(form.isSubmitting);
  let isLoading = $state(form.isLoading);
  let submitCount = $state(form.submitCount);

  const unsubscribe = form.subscribe(() => {
    values = form.getValues();
    errors = form.errors;
    isDirty = form.isDirty;
    isValid = form.isValid;
    isValidating = form.isValidating;
    isSubmitting = form.isSubmitting;
    isLoading = form.isLoading;
    submitCount = form.submitCount;
  });

  function field<P extends FieldPath<T>>(path: P): RuneField<FieldPathValue<T, P>> {
    const handle = form.register(path);
    return {
      name: path,
      get value(): FieldPathValue<T, P> {
        return getPath(values, path as string) as FieldPathValue<T, P>;
      },
      set value(next: FieldPathValue<T, P>) {
        form.setValue(path, next);
      },
      get error(): string | undefined {
        return errors[path as string];
      },
      get isDirty(): boolean {
        return !deepEqual(
          getPath(values, path as string),
          getPath(form.getInitialValues(), path as string)
        );
      },
      get isTouched(): boolean {
        return handle.isTouched;
      },
      get isValid(): boolean {
        return !((path as string) in errors);
      }
    };
  }

  return {
    form,
    get values() {
      return values;
    },
    get errors() {
      return errors;
    },
    get formState() {
      return { isDirty, isValid, isValidating, isSubmitting, isLoading, submitCount };
    },
    field,
    register: field,
    submit: () => form.submit(),
    reset: () => form.reset(),
    destroy: unsubscribe
  };
}
