# 3.3. Rendimiento, Estado y Headless Register

## Arquitectura basada en Observables / Señales

El estado de cada campo se **aísla** para evitar re-renderizar todo el árbol de componentes cuando un único input cambia de valor. Esto se logra mediante un modelo de suscripciones reactivas ligeras (Observables / Señales), consumible desde cualquier framework de UI sin re-renders innecesarios.

## Granular State Engine

Seguimiento granular a nivel de campo y formulario:

| Flag           | Ámbito             | Descripción                         |
| -------------- | ------------------ | ----------------------------------- |
| `isDirty`      | campo / formulario | El valor difiere del valor inicial. |
| `isTouched`    | campo              | El usuario interactuó con el campo. |
| `isValid`      | campo / formulario | El valor cumple el esquema.         |
| `isValidating` | formulario         | Validación asíncrona en curso.      |
| `isSubmitting` | formulario         | Petición CRUD en curso.             |
| `submitCount`  | formulario         | Número de intentos de envío.        |
| `errors`       | campo / formulario | Errores de validación actuales.     |

## Headless Register

Helpers agnósticos de registro de campos:

- `register('fieldName')` devuelve los listeners (`onChange`, `onBlur`) y `value` listos para cualquier tag `<input>` o componente personalizado.
- `bindInput()` genera bindings universales para componentes.
- `createFieldArray('items')` expone `append`, `prepend`, `remove`, `swap`, `move` e `insert` para colecciones dinámicas.

```ts
const nameField = form.register('name');
// nameField.value, nameField.error, nameField.onChange, nameField.onBlur
```

## Draft Auto-Persistence

- Guardado automático de borradores en **almacenamiento local** (Storage Adapter / IndexedDB).
- **Debounce configurable** para no escribir en cada keystroke.
- **Recuperación** del borrador ante recarga de página.
