# 4. Casos de Uso Documentados

## UCB-01: Formulario de Creación con Validación Zod y Envío CRUD

**Propósito**: Crear un nuevo registro vinculando el formulario directamente al recurso tipado sin escribir funciones manuales de fetch ni manipulación de errores.

```ts
import { createForm } from '@crudbera/form';
import { usersResource } from './api';

const form = createForm({
  resource: usersResource,
  mode: 'create',
  validationSchema: usersResource.schemas.create,
  initialValues: {
    name: '',
    email: '',
    role: 'viewer'
  },
  onSubmitSuccess: (createdUser) => {
    console.log('Usuario creado con éxito:', createdUser.id);
  }
});

// Manejo desde la UI (Agnóstico o con Adaptador)
const nameField = form.register('name');
// nameField.value, nameField.error, nameField.onChange, nameField.onBlur
```

## UCB-02: Formulario de Edición con Dirty-Check (PATCH Parcial)

**Propósito**: Editar un usuario existente enviando únicamente los campos que sufrieron modificaciones reales.

```ts
const editForm = createForm({
  resource: usersResource,
  mode: 'edit',
  id: 'usr_998',
  loadInitialData: true, // Ejecuta usersResource.getById('usr_998') automáticamente
  patchOnlyDirty: true, // Envía sólo { name: 'Nuevo' } en lugar de toda la entidad
  onConflict: (serverData) => {
    // Resuelve conflicto ETag / 409 si otro usuario modificó el registro
    alert('El registro fue actualizado en el servidor mientras lo editabas.');
  }
});
```

## UCB-03: Formularios con Listas Dinámicas Anidadas (Array Fields)

**Propósito**: Gestionar colecciones de sub-entidades (por ejemplo: ítems de una factura o teléfonos de un contacto) de forma tipada y reactiva.

```ts
const invoiceForm = createForm({
  initialValues: {
    client: '',
    items: [{ description: '', quantity: 1, price: 0 }]
  }
});

const { fields, append, remove } = invoiceForm.createFieldArray('items');

// Añadir un ítem
append({ description: 'Suscripción Anual', quantity: 1, price: 120 });
// Eliminar por índice
remove(0);
```
