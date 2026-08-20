import { useCallback, useRef, useSyncExternalStore } from 'react';
import {
  createForm,
  type FieldPath,
  type FieldPathValue,
  type FormConfig,
  type FormErrors,
  type FormInstance
} from '@crudbera/form';

export interface ReactInputProps<V> {
  name: string;
  value: V;
  onChange: (event: unknown) => void;
  onBlur: () => void;
}

export interface FormStateSnapshot {
  isDirty: boolean;
  isValid: boolean;
  isValidating: boolean;
  isSubmitting: boolean;
  isLoading: boolean;
  submitCount: number;
}

export interface UseCrudberaFormResult<T> {
  form: FormInstance<T>;
  values: T;
  errors: FormErrors;
  formState: FormStateSnapshot;
  register<P extends FieldPath<T>>(path: P): ReactInputProps<FieldPathValue<T, P>>;
  submit(): Promise<T | undefined>;
  reset(): void;
  setValue<P extends FieldPath<T>>(path: P, value: FieldPathValue<T, P>): void;
}

function extractEventValue(event: unknown): unknown {
  if (event && typeof event === 'object' && 'target' in event) {
    const target = (event as { target: { type?: string; checked?: boolean; value?: unknown } })
      .target;
    if (target.type === 'checkbox') {
      return target.checked;
    }
    return target.value;
  }
  return event;
}

export function useCrudberaForm<T>(options: FormConfig<T>): UseCrudberaFormResult<T> {
  const formRef = useRef<FormInstance<T> | null>(null);
  if (formRef.current === null) {
    formRef.current = createForm<T>(options);
  }
  const form = formRef.current;

  useSyncExternalStore(
    useCallback((listener: () => void) => form.subscribe(listener), [form]),
    useCallback(() => form.version, [form])
  );

  const register = useCallback(
    <P extends FieldPath<T>>(path: P): ReactInputProps<FieldPathValue<T, P>> => {
      const field = form.register(path);
      return {
        name: field.name,
        value: field.value as FieldPathValue<T, P>,
        onChange: (event: unknown) =>
          field.onChange(extractEventValue(event) as FieldPathValue<T, P>),
        onBlur: () => field.onBlur()
      };
    },
    [form]
  );

  const submit = useCallback(() => form.submit(), [form]);
  const reset = useCallback(() => form.reset(), [form]);

  return {
    form,
    values: form.getValues(),
    errors: form.errors,
    formState: {
      isDirty: form.isDirty,
      isValid: form.isValid,
      isValidating: form.isValidating,
      isSubmitting: form.isSubmitting,
      isLoading: form.isLoading,
      submitCount: form.submitCount
    },
    register,
    submit,
    reset,
    setValue: (path, value) => form.setValue(path, value)
  };
}
