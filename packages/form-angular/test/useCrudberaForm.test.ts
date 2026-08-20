import { describe, expect, it } from 'vitest';
import { createResource } from '@crudbera/form';
import { useCrudberaForm } from '../src';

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

describe('useCrudberaForm (Angular signals)', () => {
  it('expone campos como signals con computed reactivo', () => {
    const { field, values, formState } = useCrudberaForm<User>({
      resource: usersResource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' }
    });

    expect(values().name).toBe('');

    const name = field('name');
    expect(name.value()).toBe('');

    name.set('Ana');
    expect(values().name).toBe('Ana');
    expect(name.value()).toBe('Ana');
    expect(name.isDirty()).toBe(true);
    expect(formState.isDirty()).toBe(true);
  });

  it('sincroniza errors al fallar la validación', async () => {
    const { field, errors, formState, submit } = useCrudberaForm<User>({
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

    field('email').set('dupe@test.dev');
    await submit();
    expect(errors().email).toBe('El email ya existe');
    expect(field('email').error()).toBe('El email ya existe');
    expect(formState.submitCount()).toBe(1);
    expect(formState.isSubmitting()).toBe(false);
  });

  it('destroy desuscribe el store', () => {
    const { form, values, destroy } = useCrudberaForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    expect(values().name).toBe('');
    destroy();
    form.setValue('name', 'Sin efecto');
    expect(values().name).toBe('');
  });

  it('onChange/onBlur marcan touched', () => {
    const { field } = useCrudberaForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    const name = field('name');
    name.onBlur();
    expect(name.isTouched()).toBe(true);
    name.onChange('Ana');
    expect(name.value()).toBe('Ana');
  });
});
