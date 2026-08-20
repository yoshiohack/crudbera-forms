import type { StandardSchemaV1 } from '@standard-schema/spec';

export type MaybePromise<T> = T | Promise<T>;

export type FormErrors = Record<string, string>;

export interface StorageAdapter {
  get<T>(key: string): MaybePromise<T | null | undefined>;
  set(key: string, value: unknown): MaybePromise<void>;
  remove(key: string): MaybePromise<void>;
}

export interface CrudResource<T> {
  getById(id: string | number): MaybePromise<T>;
  create(data: T): MaybePromise<T>;
  update?(id: string | number, data: T): MaybePromise<T>;
  patch?(id: string | number, data: Partial<T>): MaybePromise<T>;
  schemas?: {
    create?: StandardSchemaV1<unknown, unknown>;
    update?: StandardSchemaV1<unknown, unknown>;
  };
}

export type FormMode = 'create' | 'edit';

export type ValidationTrigger = 'onChange' | 'onBlur' | 'onSubmit';

export interface DraftConfig {
  key: string;
  storage?: StorageAdapter;
  debounceMs?: number;
}

export interface FormConfig<T> {
  resource?: CrudResource<T>;
  mode?: FormMode;
  id?: string | number;
  loadInitialData?: boolean;
  patchOnlyDirty?: boolean;
  validationSchema?: StandardSchemaV1<unknown, unknown>;
  initialValues: T;
  transform?: (values: T) => T;
  validateOn?: ValidationTrigger[];
  draft?: DraftConfig;
  onSubmitSuccess?: (data: T) => void;
  onSubmitError?: (error: unknown) => void;
  onConflict?: (serverData: T) => void;
}

export interface FieldSnapshot<V> {
  value: V;
  error?: string;
  isDirty: boolean;
  isTouched: boolean;
  isValid: boolean;
}

export interface FieldHandle<V> {
  readonly value: V;
  readonly error: string | undefined;
  readonly isDirty: boolean;
  readonly isTouched: boolean;
  readonly isValid: boolean;
  readonly name: string;
  set(next: V): void;
  onChange(next: V): void;
  onBlur(): void;
  subscribe(listener: (snapshot: FieldSnapshot<V>) => void): () => void;
}

export type InputBindings<V> = Pick<
  FieldHandle<V>,
  'name' | 'value' | 'error' | 'isDirty' | 'isTouched' | 'isValid'
> & {
  bind: {
    name: string;
    value: V;
    onInput: (event: unknown) => void;
    onChange: (event: unknown) => void;
    onBlur: () => void;
  };
};

export interface FieldArrayApi<TItem> {
  readonly name: string;
  readonly fields: FieldHandle<TItem>[];
  append(value: TItem): void;
  prepend(value: TItem): void;
  remove(index: number): void;
  swap(a: number, b: number): void;
  move(from: number, to: number): void;
  insert(index: number, value: TItem): void;
  subscribe(listener: () => void): () => void;
}
