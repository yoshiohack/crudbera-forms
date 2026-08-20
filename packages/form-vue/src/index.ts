import { reactive, ref, type Ref } from 'vue';
import {
  createForm,
  type FieldPath,
  type FieldPathValue,
  type FormConfig,
  type FormErrors,
  type FormInstance
} from '@crudbera/form';

export interface ReactiveField<V> {
  readonly name: string;
  value: V;
  readonly error: string | undefined;
  readonly isDirty: boolean;
  readonly isTouched: boolean;
  readonly isValid: boolean;
}

export interface FormStateRefs {
  isDirty: Ref<boolean>;
  isValid: Ref<boolean>;
  isValidating: Ref<boolean>;
  isSubmitting: Ref<boolean>;
  isLoading: Ref<boolean>;
  submitCount: Ref<number>;
}

export interface UseCrudberaFormResult<T> {
  form: FormInstance<T>;
  values: Ref<T>;
  errors: Ref<FormErrors>;
  formState: FormStateRefs;
  field<P extends FieldPath<T>>(path: P): ReactiveField<FieldPathValue<T, P>>;
  register<P extends FieldPath<T>>(path: P): ReactiveField<FieldPathValue<T, P>>;
  submit(): Promise<T | undefined>;
  reset(): void;
}

export function useCrudberaForm<T>(options: FormConfig<T>): UseCrudberaFormResult<T> {
  const form = createForm<T>(options);
  const version = ref(0);

  const values = ref<T>(form.getValues()) as Ref<T>;
  const errors = ref<FormErrors>(form.errors);
  const isDirty = ref(form.isDirty);
  const isValid = ref(form.isValid);
  const isValidating = ref(form.isValidating);
  const isSubmitting = ref(form.isSubmitting);
  const isLoading = ref(form.isLoading);
  const submitCount = ref(form.submitCount);

  form.subscribe(() => {
    version.value++;
    values.value = form.getValues();
    errors.value = form.errors;
    isDirty.value = form.isDirty;
    isValid.value = form.isValid;
    isValidating.value = form.isValidating;
    isSubmitting.value = form.isSubmitting;
    isLoading.value = form.isLoading;
    submitCount.value = form.submitCount;
  });

  function field<P extends FieldPath<T>>(path: P): ReactiveField<FieldPathValue<T, P>> {
    const handle = form.register(path);
    return reactive({
      name: path,
      get value(): FieldPathValue<T, P> {
        void version.value;
        return handle.value as FieldPathValue<T, P>;
      },
      set value(next: FieldPathValue<T, P>) {
        handle.set(next);
      },
      get error(): string | undefined {
        void version.value;
        return handle.error;
      },
      get isDirty(): boolean {
        void version.value;
        return handle.isDirty;
      },
      get isTouched(): boolean {
        void version.value;
        return handle.isTouched;
      },
      get isValid(): boolean {
        void version.value;
        return handle.isValid;
      }
    }) as ReactiveField<FieldPathValue<T, P>>;
  }

  return {
    form,
    values,
    errors,
    formState: { isDirty, isValid, isValidating, isSubmitting, isLoading, submitCount },
    field,
    register: field,
    submit: () => form.submit(),
    reset: () => form.reset()
  };
}
