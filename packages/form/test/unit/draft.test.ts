import { describe, expect, it } from 'vitest';
import { createForm } from '../../src/core/createForm';
import type { StorageAdapter } from '../../src';

interface DraftUser {
  name: string;
  email: string;
}

function memoryStorage(): StorageAdapter & { dump: () => Record<string, string> } {
  const store: Record<string, string> = {};
  return {
    dump: () => store,
    get<T>(key: string): T | undefined {
      const raw = store[key];
      return raw ? (JSON.parse(raw) as T) : undefined;
    },
    set(key, value) {
      store[key] = JSON.stringify(value);
    },
    remove(key) {
      delete store[key];
    }
  };
}

describe('draft persistence', () => {
  it('guarda el borrador con debounce', async () => {
    const storage = memoryStorage();
    const form = createForm<DraftUser>({
      initialValues: { name: '', email: '' },
      draft: { key: 'user-draft', storage, debounceMs: 10 }
    });
    form.register('name').onChange('Ana');
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(storage.dump()['user-draft']).toBeDefined();
    expect(JSON.parse(storage.dump()['user-draft']!)).toMatchObject({ name: 'Ana' });
  });

  it('restaura el borrador al montar', async () => {
    const storage = memoryStorage();
    storage.set('user-draft', { name: 'Guardado', email: 's@test.dev' });
    const form = createForm<DraftUser>({
      initialValues: { name: '', email: '' },
      draft: { key: 'user-draft', storage }
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(form.getValues()).toMatchObject({ name: 'Guardado' });
    expect(form.isDirty).toBe(false);
  });

  it('limpia el borrador al enviar con éxito', async () => {
    const storage = memoryStorage();
    storage.set('user-draft', { name: 'Guardado', email: 's@test.dev' });
    const form = createForm<DraftUser>({
      initialValues: { name: '', email: '' },
      draft: { key: 'user-draft', storage, debounceMs: 10 }
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    await form.submit();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(storage.dump()['user-draft']).toBeUndefined();
  });
});
