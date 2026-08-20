import { describe, expect, it } from 'vitest';
import { nextTick, watchEffect } from 'vue';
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

describe('useCrudberaForm (Vue)', () => {
  it('expone fields reactivos para v-model', async () => {
    const { field } = useCrudberaForm<User>({
      resource: usersResource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' }
    });

    const name = field('name');
    let observed: unknown;
    watchEffect(() => {
      observed = name.value;
    });
    await nextTick();
    expect(observed).toBe('');

    name.value = 'Ana';
    await nextTick();
    expect(observed).toBe('Ana');
    expect(name.isDirty).toBe(true);
  });

  it('sincroniza errors, formState y values', async () => {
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

    field('email').value = 'dupe@test.dev';
    await submit();
    await nextTick();

    expect(errors.value.email).toBe('El email ya existe');
    expect(field('email').error).toBe('El email ya existe');
    expect(formState.submitCount.value).toBe(1);
    expect(formState.isSubmitting.value).toBe(false);
  });

  it('propaga setValues/reset al estado reactivo', async () => {
    const { form, values, reset } = useCrudberaForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });

    form.setValues({ name: 'Nuevo', email: 'n@test.dev', role: 'admin' });
    await nextTick();
    expect(values.value.name).toBe('Nuevo');

    reset();
    await nextTick();
    expect(values.value.name).toBe('');
  });
});
