import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createForm } from '../../src';
import { createResource } from '../../src';

const userCreateSchema = z.object({
  name: z.string().min(3, 'El nombre es requerido'),
  email: z.string().email('Email inválido'),
  role: z.enum(['viewer', 'admin']).default('viewer')
});

type User = z.output<typeof userCreateSchema>;

function makeUsersResource() {
  return createResource<User>({
    getById: async (id) => ({
      id: id as string,
      name: 'Usuario Inicial',
      email: 'inicial@test.dev',
      role: 'viewer'
    }),
    create: async (data) => {
      return { id: 'usr_001', ...data };
    },
    update: async (id, data) => ({ id, ...data }),
    patch: async (id, data) => ({ id, ...data }) as User
  });
}

describe('UCB-01: Formulario de creación con validación Zod y envío CRUD', () => {
  it('cobra vida de forma idéntica al ejemplo de la especificación', async () => {
    const usersResource = makeUsersResource();
    const onSubmitSuccess = vi.fn();
    const form = createForm<User>({
      resource: usersResource,
      mode: 'create',
      validationSchema: userCreateSchema,
      initialValues: {
        name: '',
        email: '',
        role: 'viewer'
      },
      onSubmitSuccess
    });

    const nameField = form.register('name');
    expect(nameField.value).toBe('');
    expect(nameField.error).toBeUndefined();

    await form.submit();
    expect(form.register('name').error).toBe('El nombre es requerido');

    form.setValues({ name: 'Ana Torres', email: 'ana@test.dev', role: 'admin' });
    const result = await form.submit();
    expect(result).toMatchObject({ id: 'usr_001', name: 'Ana Torres' });
    expect(onSubmitSuccess).toHaveBeenCalledWith(result);
  });
});

describe('UCB-02: Formulario de edición con dirty-check (PATCH parcial)', () => {
  it('envía únicamente los campos modificados', async () => {
    const usersResource = makeUsersResource();
    const patch = vi.fn(async (id: string, data: Partial<User>) => ({ id, ...data }) as User);
    const resource = { ...usersResource, patch };
    const onConflict = vi.fn();

    const editForm = createForm<User>({
      resource,
      mode: 'edit',
      id: 'usr_998',
      loadInitialData: true,
      patchOnlyDirty: true,
      initialValues: { name: '', email: '', role: 'viewer' },
      onConflict
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(editForm.getValues()).toMatchObject({ name: 'Usuario Inicial' });

    editForm.register('name').onChange('Nuevo');
    await editForm.submit();

    expect(patch).toHaveBeenCalledWith('usr_998', { name: 'Nuevo' });
  });

  it('no envía campos sin modificar', async () => {
    const usersResource = makeUsersResource();
    const patch = vi.fn(async (id: string, data: Partial<User>) => ({ id, ...data }) as User);
    const editForm = createForm<User>({
      resource: { ...usersResource, patch },
      mode: 'edit',
      id: 'usr_998',
      loadInitialData: true,
      patchOnlyDirty: true,
      initialValues: { name: 'Usuario Inicial', email: 'inicial@test.dev', role: 'viewer' }
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    await editForm.submit();
    expect(patch).toHaveBeenCalledWith('usr_998', {});
  });
});

describe('UCB-03: Formularios con listas dinámicas anidadas (Array Fields)', () => {
  it('gestiona ítems de una factura de forma tipada y reactiva', () => {
    const invoiceForm = createForm<{
      client: string;
      items: Array<{ description: string; quantity: number; price: number }>;
    }>({
      initialValues: {
        client: '',
        items: [{ description: '', quantity: 1, price: 0 }]
      }
    });

    const { fields, append, remove } = invoiceForm.createFieldArray('items');
    expect(fields).toHaveLength(1);

    append({ description: 'Suscripción Anual', quantity: 1, price: 120 });
    expect(invoiceForm.getValues().items).toHaveLength(2);

    remove(0);
    expect(invoiceForm.getValues().items).toHaveLength(1);
    expect(invoiceForm.getValues().items[0]).toEqual({
      description: 'Suscripción Anual',
      quantity: 1,
      price: 120
    });
  });
});
