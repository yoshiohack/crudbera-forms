import { describe, expect, it } from 'vitest';
import { createForm } from '../../src/core/createForm';
import { createResource } from '../../src/crud/resource';
import { createHttp422Error } from '../../src/crud/errors';

interface User {
  name: string;
  email: string;
  role: 'viewer' | 'admin';
}

function makeResource() {
  const calls: string[] = [];
  const resource = createResource<User>({
    getById: async (id) => ({
      id: id as string,
      name: 'Viejo',
      email: 'viejo@test.dev',
      role: 'viewer'
    }),
    create: async (data) => {
      calls.push('create');
      return { id: 'usr_001', ...data };
    },
    update: async (_id, data) => {
      calls.push('update');
      return { id: 'usr_001', ...data };
    },
    patch: async (_id, data) => {
      calls.push('patch');
      return { id: 'usr_001', ...data } as User;
    }
  });
  return { resource, calls };
}

describe('createForm', () => {
  it('crea un formulario con valores iniciales', () => {
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    expect(form.getValues()).toEqual({ name: '', email: '', role: 'viewer' });
    expect(form.isDirty).toBe(false);
    expect(form.isValid).toBe(true);
    expect(form.submitCount).toBe(0);
  });

  it('registra un campo y refleja cambios', () => {
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    const name = form.register('name');
    expect(name.value).toBe('');
    expect(name.isDirty).toBe(false);
    name.onChange('Ana');
    expect(name.value).toBe('Ana');
    expect(name.isDirty).toBe(true);
    expect(name.isTouched).toBe(true);
    expect(form.isDirty).toBe(true);
  });

  it('notifica a los suscriptores de campo', () => {
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    const name = form.register('name');
    let snapshot: { value: unknown } | undefined;
    name.subscribe((value) => {
      snapshot = value;
    });
    name.onChange('Ana');
    expect(snapshot?.value).toBe('Ana');
  });

  it('setError/clearErrors gestionan errores de forma granular', () => {
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    const email = form.register('email');
    form.setError('email', 'Email inválido');
    expect(email.error).toBe('Email inválido');
    expect(form.isValid).toBe(false);
    email.onChange('nuevo@test.dev');
    expect(email.error).toBe('Email inválido');
    form.clearErrors();
    expect(email.error).toBeUndefined();
    expect(form.isValid).toBe(true);
  });

  it('reset vuelve a los valores iniciales', () => {
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    form.register('name').onChange('Ana');
    form.register('role').onChange('admin');
    expect(form.isDirty).toBe(true);
    form.reset();
    expect(form.getValues()).toEqual({ name: '', email: '', role: 'viewer' });
    expect(form.isDirty).toBe(false);
  });

  it('bindInput expone bindings con extracción de eventos', () => {
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    const input = form.bindInput('name');
    input.bind.onChange({ target: { value: 'Ana' } });
    expect(input.value).toBe('Ana');
  });

  it('submit sin recurso valida y retorna los valores', async () => {
    let success;
    const form = createForm<User>({
      initialValues: { name: '', email: '', role: 'viewer' },
      onSubmitSuccess: (data) => {
        success = data;
      }
    });
    form.setValues({ name: 'Ana', email: 'ana@test.dev', role: 'viewer' });
    const result = await form.submit();
    expect(result).toEqual({ name: 'Ana', email: 'ana@test.dev', role: 'viewer' });
    expect(success).toEqual(result);
  });
});

describe('createForm con CRUD', () => {
  it('submit en modo create despacha resource.create', async () => {
    const { resource, calls } = makeResource();
    const form = createForm<User>({
      resource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    form.setValues({ name: 'Ana', email: 'ana@test.dev', role: 'viewer' });
    const result = await form.submit();
    expect(calls).toEqual(['create']);
    expect(result).toMatchObject({ name: 'Ana' });
  });

  it('submit en modo edit con patchOnlyDirty envía solo campos modificados', async () => {
    const { resource, calls } = makeResource();
    const form = createForm<User>({
      resource,
      mode: 'edit',
      id: 'usr_001',
      patchOnlyDirty: true,
      initialValues: { name: 'Viejo', email: 'viejo@test.dev', role: 'viewer' }
    });
    let patchPayload: unknown;
    resource.patch = async (_id, data) => {
      calls.push('patch');
      patchPayload = data;
      return { id: 'usr_001', ...data } as User;
    };
    form.register('name').onChange('Nuevo');
    await form.submit();
    expect(calls).toContain('patch');
    expect(patchPayload).toEqual({ name: 'Nuevo' });
  });

  it('submit en modo edit completo usa update', async () => {
    const { resource, calls } = makeResource();
    const form = createForm<User>({
      resource,
      mode: 'edit',
      id: 'usr_001',
      initialValues: { name: 'Viejo', email: 'viejo@test.dev', role: 'viewer' }
    });
    form.register('role').onChange('admin');
    await form.submit();
    expect(calls).toEqual(['update']);
  });

  it('ingerir errores 422 setea field.error y limpia al reescribir', async () => {
    const resource = createResource<User>({
      getById: async () => ({ name: '', email: '', role: 'viewer' }),
      create: async () => {
        throw createHttp422Error('Validation failed', {
          email: 'El email ya está en uso'
        });
      }
    });
    const form = createForm<User>({
      resource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    form.setValues({ name: 'Ana', email: 'dup@test.dev', role: 'viewer' });
    await expect(form.submit()).rejects.toThrow('Validation failed');
    expect(form.register('email').error).toBe('El email ya está en uso');
    form.register('email').onChange('nuevo@test.dev');
    expect(form.register('email').error).toBe('El email ya está en uso');
    form.clearErrors();
    expect(form.register('email').error).toBeUndefined();
  });

  it('onConflict se invoca ante un 409', async () => {
    let conflicted = false;
    const conflict = new Error('Conflict') as Error & { status: number; data: unknown };
    conflict.status = 409;
    conflict.data = { name: 'Versión del servidor', email: 's@test.dev', role: 'viewer' };
    const resource = createResource<User>({
      getById: async () => ({ name: '', email: '', role: 'viewer' }),
      create: async () => {
        throw conflict;
      }
    });
    const form = createForm<User>({
      resource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' },
      onConflict: () => {
        conflicted = true;
      }
    });
    await expect(form.submit()).rejects.toThrow('Conflict');
    expect(conflicted).toBe(true);
  });

  it('loadInitialData precarga los datos con getById', async () => {
    const { resource } = makeResource();
    const form = createForm<User>({
      resource,
      mode: 'edit',
      id: 'usr_998',
      loadInitialData: true,
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(form.getValues()).toMatchObject({ name: 'Viejo', email: 'viejo@test.dev' });
    expect(form.isLoading).toBe(false);
  });

  it('submitCount incrementa en cada submit', async () => {
    const { resource } = makeResource();
    const form = createForm<User>({
      resource,
      mode: 'create',
      initialValues: { name: '', email: '', role: 'viewer' }
    });
    await form.submit();
    await form.submit();
    expect(form.submitCount).toBe(2);
  });
});
