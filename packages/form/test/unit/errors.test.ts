import { describe, expect, it } from 'vitest';
import { normalizeHttpErrors } from '../../src/crud/errors';

describe('normalizeHttpErrors', () => {
  it('normaliza errores estilo Laravel', () => {
    const errors = normalizeHttpErrors({
      message: 'The given data was invalid.',
      errors: {
        email: ['The email field is required.'],
        name: ['The name has already been taken.']
      }
    });
    expect(errors).toEqual({
      email: 'The email field is required.',
      name: 'The name has already been taken.'
    });
  });

  it('normaliza errores estilo RFC 7807', () => {
    const errors = normalizeHttpErrors({
      type: 'https://example.com/problems/validation',
      title: 'Validation Failed',
      status: 422,
      errors: {
        role: 'El rol no es válido'
      }
    });
    expect(errors).toEqual({ role: 'El rol no es válido' });
  });

  it('aplana errores anidados', () => {
    const errors = normalizeHttpErrors({
      errors: {
        items: {
          0: {
            quantity: 'Debe ser mayor a cero'
          }
        }
      }
    });
    expect(errors).toEqual({ 'items.0.quantity': 'Debe ser mayor a cero' });
  });

  it('retorna vacío ante payloads inválidos', () => {
    expect(normalizeHttpErrors(null)).toEqual({});
    expect(normalizeHttpErrors('nope')).toEqual({});
    expect(normalizeHttpErrors({})).toEqual({});
  });
});
