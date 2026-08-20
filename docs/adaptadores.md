# 5. Integración con Frameworks de UI (Adaptadores)

Crudbera Forms es un motor puramente desacoplado del DOM. Los adaptadores exponen primitivas específicas de cada framework sin romper el núcleo headless.

Todos los adaptadores consumen el core `@crudbera/form` y mantienen la misma configuración (`resource`, `mode`, `id`, `patchOnlyDirty`, `validationSchema`, `initialValues`, callbacks, etc.).

| Paquete Adaptador       | Primitiva / Hook Expuesto  | Sintaxis en Template                                                    |
| ----------------------- | -------------------------- | ----------------------------------------------------------------------- |
| `@crudbera/form-vue`    | `useCrudberaForm(options)` | `<input v-model="name.value" :aria-invalid="!!name.error" />`           |
| `@crudbera/form-react`  | `useCrudberaForm(options)` | `<input {...register('name')} />` + `{errors.name && <span>...</span>}` |
| `@crudbera/form-svelte` | `createFormRune(options)`  | `<input bind:value={name.value} />`                                     |
| `@crudbera/form-angular` | `useCrudberaForm(options)` | `<input [value]="name.value()" (input)="name.set($any($event.target).value)" />` |

## React (`@crudbera/form-react`)

El hook `useCrudberaForm` usa `useSyncExternalStore` para re-renderizar solo cuando el estado del formulario cambia. `register(path)` devuelve props listas para el input.

```tsx
import { useCrudberaForm } from '@crudbera/form-react';
import { usersResource } from './api';

function UserForm() {
  const { register, errors, formState, submit } = useCrudberaForm({
    resource: usersResource,
    mode: 'create',
    validationSchema: usersResource.schemas.create,
    initialValues: { name: '', email: '', role: 'viewer' },
    onSubmitSuccess: (createdUser) => console.log('Creado:', createdUser.id)
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <input aria-label="name" {...register('name')} />
      {errors.name && <span>{errors.name}</span>}
      <button disabled={formState.isSubmitting}>Guardar</button>
    </form>
  );
}
```

## Vue 3 (`@crudbera/form-vue`)

El composable `useCrudberaForm` expone `register(path)`/`field(path)` que devuelven un objeto reactivo con getters/setters: `name.value` se lee y se escribe de forma reactiva (ideal para `v-model`).

```vue
<script setup>
import { useCrudberaForm } from '@crudbera/form-vue';

const { register, errors, formState, submit } = useCrudberaForm({
  resource: usersResource,
  mode: 'create',
  validationSchema: usersResource.schemas.create,
  initialValues: { name: '', email: '', role: 'viewer' }
});

const name = register('name');
</script>

<template>
  <form @submit.prevent="submit()">
    <input v-model="name.value" :aria-invalid="!!name.error" />
    <span v-if="name.error">{{ name.error }}</span>
    <button :disabled="formState.isSubmitting.value">Guardar</button>
  </form>
</template>
```

## Svelte 5 (`@crudbera/form-svelte`)

El factory `createFormRune` usa runes (`$state`) de Svelte 5. Los fields expuestos tienen getters/setters reactivos que leen el estado del rune.

```svelte
<script>
  import { createFormRune } from '@crudbera/form-svelte';

  const form = createFormRune({
    resource: usersResource,
    mode: 'create',
    validationSchema: usersResource.schemas.create,
    initialValues: { name: '', email: '', role: 'viewer' }
  });

  const name = form.field('name');
</script>

<form>
  <input bind:value={name.value} aria-invalid={!!name.error} />
  {#if name.error}<span>{name.error}</span>{/if}
  <button disabled={form.formState.isSubmitting} onclick={() => form.submit()}>
    Guardar
  </button>
</form>
```

> Nota: `destroy()` desuscribe el form del store. En Svelte, invócalo en `$effect` de limpieza si gestionas el ciclo de vida manualmente.

## Angular (`@crudbera/form-angular`)

El factory `useCrudberaForm` expone el estado del formulario como **Angular Signals**: `values`, `errors`, `formState` y cada campo (`field(path)`) son `computed` que dependen de un signal de versión interno. Son seguros para usar en templates (Change Detection onPush) y en `effect`.

```ts
import { Component } from '@angular/core';
import { useCrudberaForm } from '@crudbera/form-angular';
import { usersResource } from './api';

@Component({ ... })
export class UserFormComponent {
  userForm = useCrudberaForm<User>({
    resource: usersResource,
    mode: 'create',
    validationSchema: usersResource.schemas.create,
    initialValues: { name: '', email: '', role: 'viewer' }
  });

  name = this.userForm.field('name');
}
```

```html
<form (ngSubmit)="userForm.submit()">
  <input
    [value]="name.value()"
    [attr.aria-invalid]="!!name.error()"
    (input)="name.set($any($event.target).value)"
    (blur)="name.onBlur()"
  />
  @if (name.error()) {
    <span>{{ name.error() }}</span>
  }
  <button [disabled]="userForm.formState.isSubmitting()">Guardar</button>
</form>
```

> Nota: `destroy()` desuscribe el store. En un componente, invócalo desde `ngOnDestroy` (o usa `DestroyRef.onDestroy(destroy)` en un entorno de inyección).

## Extensibilidad

Gracias al núcleo headless (`register`, `bindInput`, suscripciones reactivas y el contador `version` para stores externos), es posible construir adaptadores para cualquier otro framework (Web Components, Solid, Qwik, etc.) sin modificar la librería base.

### Contrato para nuevos adaptadores

El core `FormInstance` expone:

- `subscribe(listener)` / `version` → para hooks como `useSyncExternalStore`, `watchEffect` o runes.
- `register(path)` → `FieldHandle` con `value`, `error`, `isDirty`, `isTouched`, `isValid` y métodos `set`, `onChange`, `onBlur`.
- `submit()`, `reset()`, `setValue()`, `createFieldArray()` → mutaciones y flujo CRUD.
