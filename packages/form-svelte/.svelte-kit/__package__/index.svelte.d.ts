import {
  type FieldPath,
  type FieldPathValue,
  type FormConfig,
  type FormErrors,
  type FormInstance
} from '@crudbera/form';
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
export declare function createFormRune<T>(options: FormConfig<T>): CreateFormRuneResult<T>;
