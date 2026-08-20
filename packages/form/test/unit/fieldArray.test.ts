import { describe, expect, it } from 'vitest';
import { createForm } from '../../src/core/createForm';
import { diffDirty } from '../../src/utils/deep';

interface Invoice {
  client: string;
  items: Array<{ description: string; quantity: number; price: number }>;
}

describe('diffDirty', () => {
  it('retorna vacío si no hay diferencias', () => {
    const original = { a: 1, b: { c: 2 } };
    expect(diffDirty(original, { a: 1, b: { c: 2 } })).toEqual({});
  });

  it('retorna solo los campos modificados de forma anidada', () => {
    const original = { a: 1, b: { c: 2, d: 3 } };
    const current = { a: 1, b: { c: 9, d: 3 } };
    expect(diffDirty(original, current)).toEqual({ b: { c: 9 } });
  });

  it('incluye campos nuevos', () => {
    const original = { a: 1 };
    const current = { a: 1, b: 2 };
    expect(diffDirty(original, current)).toEqual({ b: 2 });
  });
});

describe('createFieldArray', () => {
  const initial: Invoice = {
    client: '',
    items: [{ description: '', quantity: 1, price: 0 }]
  };

  function makeForm() {
    return createForm<Invoice>({ initialValues: initial });
  }

  it('expone los fields actuales', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    expect(array.fields).toHaveLength(1);
    expect(array.fields[0]!.name).toBe('items.0');
    expect(array.fields[0]!.value).toEqual({ description: '', quantity: 1, price: 0 });
  });

  it('append agrega un ítem al final', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    array.append({ description: 'Suscripción Anual', quantity: 1, price: 120 });
    expect(form.getValues().items).toHaveLength(2);
    expect(form.getValues().items[1]).toEqual({
      description: 'Suscripción Anual',
      quantity: 1,
      price: 120
    });
  });

  it('prepend agrega un ítem al inicio', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    array.prepend({ description: 'Nuevo', quantity: 1, price: 10 });
    expect(form.getValues().items).toHaveLength(2);
    expect(form.getValues().items[0]!.description).toBe('Nuevo');
  });

  it('insert inserta en un índice específico', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    array.append({ description: 'B', quantity: 1, price: 2 });
    array.insert(1, { description: 'A', quantity: 1, price: 1 });
    expect(form.getValues().items.map((i) => i.description)).toEqual(['', 'A', 'B']);
  });

  it('remove elimina por índice', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    array.append({ description: 'B', quantity: 1, price: 2 });
    array.remove(0);
    expect(form.getValues().items).toHaveLength(1);
    expect(form.getValues().items[0]!.description).toBe('B');
  });

  it('swap intercambia dos posiciones', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    array.append({ description: 'B', quantity: 1, price: 2 });
    array.append({ description: 'C', quantity: 1, price: 3 });
    array.swap(0, 2);
    expect(form.getValues().items.map((i) => i.description)).toEqual(['C', 'B', '']);
  });

  it('move reposiciona un ítem', () => {
    const form = makeForm();
    const array = form.createFieldArray('items');
    array.append({ description: 'B', quantity: 1, price: 2 });
    array.append({ description: 'C', quantity: 1, price: 3 });
    array.move(2, 0);
    expect(form.getValues().items.map((i) => i.description)).toEqual(['C', '', 'B']);
  });

  it('registra campos anidados dentro de ítems', () => {
    const form = makeForm();
    form.createFieldArray('items').append({ description: 'X', quantity: 2, price: 5 });
    const desc = form.register('items.1.description');
    expect(desc.value).toBe('X');
    desc.onChange('Y');
    expect(form.getValues().items[1]!.description).toBe('Y');
  });
});
