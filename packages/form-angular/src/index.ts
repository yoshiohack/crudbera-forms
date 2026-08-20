import { computed, signal, type Signal } from '@angular/core';
import {
  createForm,
  type FieldPath,
  type FieldPathValue,
  type FormConfig,
  type FormErrors,
  type FormInstance
} from '@crudbera/form';

export interface AngularField<V> {
  readonly name: string;
  readonly value: Signal<V>;
  readonly error: Signal<string | undefined>;
  readonly isDirty: Signal<boolean>;
  readonly isTouched: Signal<boolean>;
  readonly isValid: Signal<boolean>;
  set(next: V): void;
  onChange(next: V): void;
  onBlur(): void;
}

export interface AngularFormState {
  readonly isDirty: Signal<boolean>;
  readonly isValid: Signal<boolean>;
  readonly isValidating: Signal<boolean>;
  readonly isSubmitting: Signal<boolean>;
  readonly isLoading: Signal<boolean>;
  readonly submitCount: Signal<number>;
}

export interface UseCrudberaFormResult<T> {
  form: FormInstance<T>;
  values: Signal<T>;
  errors: Signal<FormErrors>;
  formState: AngularFormState;
  field<P extends FieldPath<T>>(path: P): AngularField<FieldPathValue<T, P>>;
  register<P extends FieldPath<T>>(path: P): AngularField<FieldPathValue<T, P>>;
  submit(): Promise<T | undefined>;
  reset(): void;
  destroy(): void;
}

export function useCrudberaForm<T>(options: FormConfig<T>): UseCrudberaFormResult<T> {
  const form = createForm<T>(options);
  const version = signal(0);
  const unsubscribe = form.subscribe(() => {
    version.update((v) => v + 1);
  });

  const values = computed(() => {
    version();
    return form.getValues();
  });
  const errors = computed(() => {
    version();
    return form.errors;
  });
  const formState: AngularFormState = {
    isDirty: computed(() => {
      version();
      return form.isDirty;
    }),
    isValid: computed(() => {
      version();
      return form.isValid;
    }),
    isValidating: computed(() => {
      version();
      return form.isValidating;
    }),
    isSubmitting: computed(() => {
      version();
      return form.isSubmitting;
    }),
    isLoading: computed(() => {
      version();
      return form.isLoading;
    }),
    submitCount: computed(() => {
      version();
      return form.submitCount;
    })
  };

  function field<P extends FieldPath<T>>(path: P): AngularField<FieldPathValue<T, P>> {
    const handle = form.register(path);
    return {
      name: path,
      value: computed(() => {
        version();
        return handle.value as FieldPathValue<T, P>;
      }),
      error: computed(() => {
        version();
        return handle.error;
      }),
      isDirty: computed(() => {
        version();
        return handle.isDirty;
      }),
      isTouched: computed(() => {
        version();
        return handle.isTouched;
      }),
      isValid: computed(() => {
        version();
        return handle.isValid;
      }),
      set: (next) => handle.set(next),
      onChange: (next) => handle.onChange(next),
      onBlur: () => handle.onBlur()
    };
  }

  return {
    form,
    values,
    errors,
    formState,
    field,
    register: field,
    submit: () => form.submit(),
    reset: () => form.reset(),
    destroy: unsubscribe
  };
}
