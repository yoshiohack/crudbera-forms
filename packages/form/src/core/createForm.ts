import type { StandardSchemaV1 } from '@standard-schema/spec';
import { Signal } from '../reactives/signal';
import {
  type CrudResource,
  type DraftConfig,
  type FieldArrayApi,
  type FieldHandle,
  type FieldSnapshot,
  type FormConfig,
  type FormErrors,
  type InputBindings,
  type StorageAdapter,
  type ValidationTrigger
} from '../types';
import { getPath, setPath, clone } from '../utils/path';
import { deepEqual, diffDirty } from '../utils/deep';
import {
  type FieldArrayItem,
  type FieldArrayName,
  type FieldPath,
  type FieldPathValue
} from '../utils/fieldpath';
import { validateSchema } from '../validation/schema';
import { defaultTransform, transformValues } from '../crud/transform';
import { errorsFromHttpError, isConflictError, isHttp422 } from '../crud/errors';

export interface FormInstance<T> {
  getValues(): T;
  getInitialValues(): T;
  setValue<P extends FieldPath<T>>(path: P, value: FieldPathValue<T, P>): void;
  setValues(values: T): void;
  register<P extends FieldPath<T>>(path: P): FieldHandle<FieldPathValue<T, P>>;
  bindInput<P extends FieldPath<T>>(path: P): InputBindings<FieldPathValue<T, P>>;
  createFieldArray<N extends FieldArrayName<T>>(name: N): FieldArrayApi<FieldArrayItem<T, N>>;
  dirtyValues(): Partial<T>;
  reset(): void;
  submit(): Promise<T | undefined>;
  setError(path: string, message: string | undefined): void;
  clearErrors(): void;
  readonly errors: FormErrors;
  readonly isDirty: boolean;
  readonly isValid: boolean;
  readonly isValidating: boolean;
  readonly isSubmitting: boolean;
  readonly isLoading: boolean;
  readonly submitCount: number;
  readonly version: number;
  subscribe(listener: () => void): () => void;
}

const defaultTriggers: ValidationTrigger[] = ['onChange', 'onBlur', 'onSubmit'];

export function createForm<T>(config: FormConfig<T>): FormInstance<T> {
  const mode = config.mode ?? 'create';
  const triggers = config.validateOn ?? defaultTriggers;

  const valuesSignal = new Signal<T>(clone(config.initialValues));
  let initialValues = clone(config.initialValues);

  const errorsMap = new Map<string, string>();
  const touched = new Set<string>();
  const fields = new Map<string, () => FieldHandle<unknown>>();
  const fieldArrayListeners = new Set<() => void>();

  const isValidating = new Signal(false);
  const isSubmitting = new Signal(false);
  const isLoading = new Signal(false);
  const submitCount = new Signal(0);
  const notifySignal = new Signal(0);

  let draftTimer: ReturnType<typeof setTimeout> | undefined;
  let draftCleared = false;

  function notify(): void {
    notifySignal.set(notifySignal.get() + 1);
    for (const listener of fieldArrayListeners) {
      listener();
    }
    saveDraft();
  }

  function resolveSchema(): StandardSchemaV1<unknown, unknown> | undefined {
    if (config.validationSchema) {
      return config.validationSchema;
    }
    const schemas = config.resource?.schemas;
    if (!schemas) {
      return undefined;
    }
    return mode === 'create' ? schemas.create : schemas.update;
  }

  function computeSnapshot(path: string): FieldSnapshot<unknown> {
    const values = valuesSignal.get();
    return {
      value: getPath(values, path),
      error: errorsMap.get(path),
      isDirty: !deepEqual(getPath(values, path), getPath(initialValues, path)),
      isTouched: touched.has(path),
      isValid: !errorsMap.has(path)
    };
  }

  function setError(path: string, message: string | undefined): void {
    if (message === undefined) {
      errorsMap.delete(path);
    } else {
      errorsMap.set(path, message);
    }
    notify();
  }

  function emitErrors(): void {
    notify();
  }

  async function validateField(path: string): Promise<void> {
    const schema = resolveSchema();
    if (!schema) {
      return;
    }
    isValidating.set(true);
    try {
      const result = await validateSchema(schema, valuesSignal.get(), new Set([path]));
      if (result.success) {
        errorsMap.delete(path);
      } else {
        errorsMap.set(path, result.errors[path] ?? 'Valor inválido');
      }
    } finally {
      isValidating.set(false);
      notify();
    }
  }

  async function validateAll(): Promise<boolean> {
    const schema = resolveSchema();
    if (!schema) {
      return true;
    }
    isValidating.set(true);
    try {
      const result = await validateSchema(schema, valuesSignal.get());
      errorsMap.clear();
      for (const [path, message] of Object.entries(result.errors)) {
        errorsMap.set(path, message);
      }
      notify();
      return result.success;
    } finally {
      isValidating.set(false);
    }
  }

  function setValue(path: string, value: unknown): void {
    valuesSignal.set((previous) => {
      const next = clone(previous);
      setPath(next, path, clone(value));
      return next;
    });
    notify();
  }

  function onChangeField(path: string, value: unknown): void {
    touched.add(path);
    setValue(path, value);
    if (triggers.includes('onChange')) {
      void validateField(path);
    }
  }

  function onBlurField(path: string): void {
    touched.add(path);
    notify();
    if (triggers.includes('onBlur')) {
      void validateField(path);
    }
  }

  function getField(path: string): FieldHandle<unknown> {
    let factory = fields.get(path);
    if (!factory) {
      factory = () => {
        return {
          get value() {
            return computeSnapshot(path).value;
          },
          get error() {
            return errorsMap.get(path);
          },
          get isDirty() {
            return computeSnapshot(path).isDirty;
          },
          get isTouched() {
            return touched.has(path);
          },
          get isValid() {
            return !errorsMap.has(path);
          },
          name: path,
          set: (value: unknown) => {
            setValue(path, value);
          },
          onChange: (value: unknown) => {
            onChangeField(path, value);
          },
          onBlur: () => {
            onBlurField(path);
          },
          subscribe: (listener: (snapshot: FieldSnapshot<unknown>) => void) => {
            listener(computeSnapshot(path));
            return notifySignal.subscribe(() => listener(computeSnapshot(path)));
          }
        };
      };
      fields.set(path, factory);
    }
    return factory();
  }

  function bindInput(path: string): InputBindings<unknown> {
    const field = getField(path);
    const extract = (event: unknown): unknown => {
      if (event && typeof event === 'object' && 'target' in event) {
        const target = (event as { target: { type?: string; checked?: boolean; value?: unknown } })
          .target;
        if (target.type === 'checkbox') {
          return target.checked;
        }
        return target.value;
      }
      return event;
    };
    return {
      name: field.name,
      get value() {
        return field.value;
      },
      get error() {
        return field.error;
      },
      get isDirty() {
        return field.isDirty;
      },
      get isTouched() {
        return field.isTouched;
      },
      get isValid() {
        return field.isValid;
      },
      bind: {
        name: field.name,
        value: field.value,
        onInput: (event: unknown) => field.onChange(extract(event)),
        onChange: (event: unknown) => field.onChange(extract(event)),
        onBlur: () => field.onBlur()
      }
    };
  }

  function getItems(name: string): unknown[] {
    const value = getPath(valuesSignal.get(), name);
    return Array.isArray(value) ? (value as unknown[]) : [];
  }

  function createFieldArray<N extends FieldArrayName<T>>(
    name: N
  ): FieldArrayApi<FieldArrayItem<T, N>> {
    const setItems = (items: unknown[]): void => {
      setValue(name as string, items);
    };
    return {
      name: name as string,
      get fields(): FieldHandle<FieldArrayItem<T, N>>[] {
        return getItems(name as string).map(
          (_item, index) => getField(`${name}.${index}`) as FieldHandle<FieldArrayItem<T, N>>
        );
      },
      append: (value) => {
        setItems([...getItems(name as string), clone(value)]);
      },
      prepend: (value) => {
        setItems([clone(value), ...getItems(name as string)]);
      },
      insert: (index, value) => {
        const items = getItems(name as string);
        items.splice(index, 0, clone(value));
        setItems(items);
      },
      remove: (index) => {
        setItems(getItems(name as string).filter((_item, i) => i !== index));
      },
      swap: (a, b) => {
        const items = getItems(name as string);
        const copy = items.slice();
        const temp = copy[a];
        copy[a] = copy[b]!;
        copy[b] = temp;
        setItems(copy);
      },
      move: (from, to) => {
        const items = getItems(name as string);
        const copy = items.slice();
        const [item] = copy.splice(from, 1);
        copy.splice(to, 0, item);
        setItems(copy);
      },
      subscribe: (listener) => {
        fieldArrayListeners.add(listener);
        return () => {
          fieldArrayListeners.delete(listener);
        };
      }
    };
  }

  function saveDraft(): void {
    const draft = config.draft;
    if (!draft || draftCleared) {
      return;
    }
    const storage = draft.storage ?? safeLocalStorage();
    const debounceMs = draft.debounceMs ?? 500;
    if (draftTimer) {
      clearTimeout(draftTimer);
    }
    draftTimer = setTimeout(() => {
      void storage.set(draft.key, valuesSignal.get());
    }, debounceMs);
  }

  function clearDraft(): void {
    const draft = config.draft;
    if (!draft) {
      return;
    }
    draftCleared = true;
    const storage = draft.storage ?? safeLocalStorage();
    if (draftTimer) {
      clearTimeout(draftTimer);
    }
    void storage.remove(draft.key);
  }

  async function restoreDraft(): Promise<void> {
    const draft = config.draft;
    if (!draft) {
      return;
    }
    const storage = draft.storage ?? safeLocalStorage();
    try {
      const saved = await storage.get<T>(draft.key);
      if (saved !== null && saved !== undefined) {
        valuesSignal.set(clone(saved));
        initialValues = clone(saved);
        notify();
      }
    } catch {
      // storage read failed
    }
  }

  async function loadInitialData(): Promise<void> {
    if (!config.loadInitialData || config.id === undefined || !config.resource) {
      return;
    }
    isLoading.set(true);
    try {
      const data = await config.resource.getById(config.id);
      valuesSignal.set(clone(data));
      initialValues = clone(data);
      notify();
    } catch (error) {
      config.onSubmitError?.(error);
    } finally {
      isLoading.set(false);
      notify();
    }
  }

  void restoreDraft();
  void loadInitialData();

  return {
    getValues: () => valuesSignal.get(),
    getInitialValues: () => initialValues,
    setValue: (path, value) => {
      setValue(path as string, value);
    },
    setValues: (values) => {
      valuesSignal.set(clone(values));
      notify();
    },
    register: (path) => getField(path as string) as FieldHandle<FieldPathValue<T, typeof path>>,
    bindInput: (path) => bindInput(path as string) as InputBindings<FieldPathValue<T, typeof path>>,
    createFieldArray: (name) => createFieldArray(name),
    dirtyValues: () => diffDirty(initialValues, valuesSignal.get()),
    reset: () => {
      valuesSignal.set(clone(initialValues));
      errorsMap.clear();
      touched.clear();
      notify();
    },
    submit: async (): Promise<T | undefined> => {
      if (isSubmitting.get()) {
        return undefined;
      }
      submitCount.set(submitCount.get() + 1);
      isSubmitting.set(true);
      notify();
      try {
        const values = transformValues(config.transform, valuesSignal.get());
        const finalValues = config.transform ? values : defaultTransform(values);
        if (triggers.includes('onSubmit')) {
          const valid = await validateAll();
          if (!valid) {
            return undefined;
          }
        }
        const resource = config.resource;
        if (!resource) {
          config.onSubmitSuccess?.(finalValues as T);
          clearDraft();
          return finalValues as T;
        }
        const isEdit = mode === 'edit' || config.id !== undefined;
        let result: T;
        if (!isEdit) {
          result = await resource.create(finalValues as T);
        } else {
          const id = config.id ?? (finalValues as T & { id?: string | number }).id;
          if (id === undefined) {
            throw new Error('Se requiere un identificador para editar el recurso');
          }
          if (config.patchOnlyDirty) {
            const dirty = diffDirty(initialValues, finalValues);
            result = resource.patch
              ? await resource.patch(id, dirty)
              : await resource.update!(id, dirty as T);
          } else {
            result = resource.update
              ? await resource.update(id, finalValues as T)
              : await resource.patch!(id, finalValues as T);
          }
        }
        config.onSubmitSuccess?.(result);
        clearDraft();
        return result;
      } catch (error) {
        if (isHttp422(error)) {
          const ingested = errorsFromHttpError(error);
          for (const [path, message] of Object.entries(ingested)) {
            errorsMap.set(path, message);
          }
          notify();
        }
        if (isConflictError(error)) {
          const data = (error as { data?: unknown }).data as T | undefined;
          if (data !== undefined && config.onConflict) {
            config.onConflict(data);
          }
        }
        config.onSubmitError?.(error);
        throw error;
      } finally {
        isSubmitting.set(false);
        notify();
      }
    },
    setError: (path, message) => {
      setError(path, message);
    },
    clearErrors: () => {
      errorsMap.clear();
      notify();
    },
    get errors() {
      return Object.fromEntries(errorsMap) as FormErrors;
    },
    get isDirty() {
      return !deepEqual(valuesSignal.get(), initialValues);
    },
    get isValid() {
      return errorsMap.size === 0;
    },
    get isValidating() {
      return isValidating.get();
    },
    get isSubmitting() {
      return isSubmitting.get();
    },
    get isLoading() {
      return isLoading.get();
    },
    get submitCount() {
      return submitCount.get();
    },
    get version() {
      return notifySignal.get();
    },
    subscribe: (listener) => {
      return notifySignal.subscribe(() => listener());
    }
  };
}

function safeLocalStorage(): StorageAdapter {
  return {
    get<T>(key: string): T | null | undefined {
      try {
        const raw = globalThis.localStorage?.getItem(key);
        return raw ? (JSON.parse(raw) as T) : undefined;
      } catch {
        return undefined;
      }
    },
    set(key, value) {
      try {
        globalThis.localStorage?.setItem(key, JSON.stringify(value));
      } catch {
        // storage unavailable
      }
    },
    remove(key) {
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        // storage unavailable
      }
    }
  };
}
