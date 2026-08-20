import { describe, expect, it } from 'vitest';
import { createResource } from '@crudbera/form';
import { createFormRune } from '../src/lib/index.svelte.ts';

interface User {
  name: string;
  email: string;
  role: 'viewer' | 'admin';
}

const usersResource = createResource<User>({
  getById: async () => ({ name: 'Ana', email: 'ana@test.dev', role: 'viewer' }),
  create: async (data) => ({ id: 'usr_001', ...data }),
  update: async (_id, data) => data,
  patch: async (_id, data) => data as User
});

describe('createFormRune (Svelte)', () => {
  it('expone valores reactivos y fields con getters/setters', () => {
    const form = createFormRune<User>({
      resource: usersResource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' }
    });

    expect(form.values.name).toBe('');

    const name = form.field('name');
    expect(name.value).toBe('');
    name.value = 'Ana';
    expect(form.values.name).toBe('Ana');
    expect(name.value).toBe('Ana');
    expect(name.isDirty).toBe(true);
    expect(form.formState.isDirty).toBe(true);
  });

  it('sincroniza errors al fallar la validación', async () => {
    const form = createFormRune<User>({
      resource: usersResource,
      mode: 'create',
      validationSchema: {
        '~standard': {
          version: 1,
          vendor: 'test',
          validate: (value: unknown) => {
            const record = value as { email?: string };
            if (record.email === 'dupe@test.dev') {
              return { issues: [{ message: 'El email ya existe', path: ['email'] }] };
            }
            return { value };
          }
        }
      },
      initialValues: { name: '', email: '', role: 'viewer' }
    });

    form.field('email').value = 'dupe@test.dev';
    await form.submit();
    expect(form.errors.email).toBe('El email ya existe');
    expect(form.field('email').error).toBe('El email ya existe');
    expect(form.formState.submitCount).toBe(1);
    expect(form.formState.isSubmitting).toBe(false);
  });

  it('destruye la suscripción al llamar destroy', async () => {
    const form = createFormRune<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    form.destroy();
    form.form.setValue('name', 'Sin efecto');
    expect(form.values.name).toBe('');
  });
});
