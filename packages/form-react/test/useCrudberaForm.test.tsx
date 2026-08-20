import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { z } from 'zod';
import { createResource } from '@crudbera/form';
import { useCrudberaForm } from '../src';

const schema = z.object({
  name: z.string().min(3, 'El nombre es requerido'),
  email: z.string().email('Email inválido')
});

interface User {
  name: string;
  email: string;
}

const usersResource = createResource<User>({
  getById: async () => ({ name: 'Ana', email: 'ana@test.dev' }),
  create: async (data) => ({ id: 'usr_001', ...data }),
  update: async (_id, data) => data,
  patch: async (_id, data) => data as User
});

describe('useCrudberaForm (React)', () => {
  it('registra campos y sincroniza value/errors reactivamente', async () => {
    function UserForm() {
      const { register, errors, submit, formState } = useCrudberaForm<User>({
        resource: usersResource,
        mode: 'create',
        validationSchema: schema,
        initialValues: { name: '', email: '' }
      });
      return (
        <form onSubmit={(e) => e.preventDefault()}>
          <input aria-label="name" {...register('name')} />
          {errors.name && <span data-testid="name-error">{errors.name}</span>}
          <input aria-label="email" {...register('email')} />
          {errors.email && <span data-testid="email-error">{errors.email}</span>}
          <button type="button" onClick={() => void submit()}>
            Enviar
          </button>
          <span data-testid="submitting">{String(formState.isSubmitting)}</span>
        </form>
      );
    }

    render(<UserForm />);

    const nameInput = screen.getByLabelText('name') as HTMLInputElement;
    expect(nameInput).toHaveValue('');
    fireEvent.change(nameInput, { target: { value: 'An' } });

    const emailInput = screen.getByLabelText('email') as HTMLInputElement;
    fireEvent.change(emailInput, { target: { value: 'malo' } });

    fireEvent.click(screen.getByText('Enviar'));

    await waitFor(() => {
      expect(screen.getByTestId('name-error')).toHaveTextContent('El nombre es requerido');
      expect(screen.getByTestId('email-error')).toHaveTextContent('Email inválido');
    });
  });

  it('envía valores correctos al resource y notifica submitCount', async () => {
    const create = vi.fn(async (data: User) => ({ id: 'usr_001', ...data }));
    function UserForm() {
      const { register, submit, formState } = useCrudberaForm<User>({
        resource: { ...usersResource, create },
        mode: 'create',
        initialValues: { name: '', email: '' }
      });
      return (
        <form>
          <input aria-label="name" {...register('name')} />
          <input aria-label="email" {...register('email')} />
          <button type="button" onClick={() => void submit()}>
            Enviar
          </button>
          <span data-testid="count">{formState.submitCount}</span>
        </form>
      );
    }

    render(<UserForm />);
    fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ana Torres' } });
    fireEvent.change(screen.getByLabelText('email'), { target: { value: 'ana@test.dev' } });
    fireEvent.click(screen.getByText('Enviar'));

    await waitFor(() => {
      expect(create).toHaveBeenCalledWith({ name: 'Ana Torres', email: 'ana@test.dev' });
      expect(screen.getByTestId('count')).toHaveTextContent('1');
    });
  });
});
