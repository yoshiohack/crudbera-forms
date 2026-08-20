# 5. Integración con Frameworks de UI (Adaptadores)

Crudbera Forms es un motor puramente desacoplado del DOM. Los adaptadores exponen primitivas específicas de cada framework sin romper el núcleo headless.

| Paquete Adaptador | Primitiva / Hook Expuesto | Ejemplo de Sintaxis en Template |
|---|---|---|
| `@crudbera/form-vue` | `useCrudberaForm(options)` | `<input v-model="name.value" :aria-invalid="!!name.error" />` |
| `@crudbera/form-react` | `useCrudberaForm(options)` | `<input {...register('name')} />`<br />`{errors.name && <span>...</span>}` |
| `@crudbera/form-svelte` | `createFormRune(options)` | `<input bind:value={$form.name} />` |

## Vue 3

```vue
<script setup>
const { name } = useCrudberaForm(options);
</script>

<template>
  <input v-model="name.value" :aria-invalid="!!name.error" />
  <span v-if="name.error">{{ name.error }}</span>
</template>
```

## React

```tsx
function UserForm() {
  const { register, errors } = useCrudberaForm(options);

  return (
    <form>
      <input {...register('name')} />
      {errors.name && <span>{errors.name}</span>}
    </form>
  );
}
```

## Svelte

```svelte
<script>
  const { form } = createFormRune(options);
</script>

<input bind:value={$form.name} />
```

## Extensibilidad

Gracias al núcleo headless (`register`, `bindInput`, suscripciones reactivas), es posible construir adaptadores para cualquier otro framework (Web Components, Angular Signals, etc.) sin modificar la librería base.
