# Crudbera Forms (@crudbera/form)

Framework-Agnostic Headless Form Management with Native CRUD & Schema Integration

| Paquete          | Target / Core              | Validación                    | Estado                |
| ---------------- | -------------------------- | ----------------------------- | --------------------- |
| `@crudbera/form` | TypeScript / Crudbera Core | Standard Schema (Zod/Valibot) | Especificación v1.0.0 |

## Visión

Crudbera Forms es el motor headless de gestión de formularios de la suite Crudbera. Elimina el código repetitivo entre la definición de contratos de API, la validación cliente/servidor, el seguimiento granular del estado del formulario y la ejecución directa de mutaciones CRUD (Creación, Actualización y Modificación Parcial / Patch).

Diseñado bajo una arquitectura puramente desacoplada del DOM, gestiona el ciclo de vida de los campos mediante un modelo de suscripciones reactivas ligeras, consumible desde cualquier framework de UI (Vue Composables, React Hooks, Svelte Runes, Web Components o Angular Signals) sin re-renders innecesarios.

### Sinergia Nativa con Crudbera Core

A diferencia de librerías genéricas de formularios (React Hook Form, VeeValidate), Crudbera Forms reconoce inherentemente entidades CRUD: mapea automáticamente errores HTTP 422 del backend a los campos correspondientes, gestiona flags de concurrencia optimista y detecta cambios únicamente en campos modificados (dirty fields patch payload).

## Matriz de Capacidades

| Módulo / Feature                   | Categoría    | Descripción Técnica y Alcance                                                                                                                                                             |
| ---------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Direct Resource Binding            | CRUD SYNC    | Vinculación directa a un `CrudResource`. Métodos automáticos `submit()` que discriminan internamente si ejecutan `create()`, `update()` o `patch()` según la presencia del identificador. |
| Differential Payload (Dirty Patch) | CRUD SYNC    | Extrae y envía al backend únicamente los campos modificados (`dirtyValues`), optimizando el tráfico de red y previniendo sobreescrituras en operaciones PATCH.                            |
| Standard Schema Validation         | VALIDACIÓN   | Validación asíncrona y síncrona en cliente usando el estándar unificado Standard Schema (compatible sin adaptadores con Zod, Valibot y ArkType).                                          |
| Server Error Ingestion (422)       | VALIDACIÓN   | Ingesta transparente de errores de validación normalizados desde `CrudValidationError` (RFC 7807, Laravel, NestJS), distribuyéndolos en el árbol de campos sin intervención manual.       |
| Granular State Engine              | STATE FLOW   | Seguimiento granular a nivel de campo y formulario: `isDirty`, `isTouched`, `isValid`, `isValidating`, `isSubmitting`, `submitCount` y `errors`.                                          |
| Nested & Dynamic Arrays            | STATE FLOW   | Manejo completo de estructuras anidadas profundas y colecciones dinámicas (`useFieldArray`: `append`, `prepend`, `remove`, `swap`, `move`, `insert`).                                     |
| Draft Auto-Persistence             | OFFLINE      | Guardado automático de borradores en almacenamiento local (Storage Adapter / IndexedDB) con debounce configurable y recuperación ante recarga de página.                                  |
| Headless UI Adapters               | FRAMEWORK UI | Generador de bindings universales para componentes (`register(field)`, `bindInput()`) y adaptadores para Vue 3 (`useForm`) y React (`useCrudberaForm`).                                   |

## Subsistemas

### 3.1. Sincronización Automática con Entidades CRUD

**Modos de Operación: Create vs. Edit (Patch)**

El formulario acepta una instancia de `CrudResource` y opcionalmente un ID o entidad inicial. Si existe un ID, puede precargar los datos con `resource.getById(id)`, rellenar los valores por defecto y marcar el formulario como listo. Al llamar a `form.submit()`, despacha automáticamente la operación adecuada con los tipos estrictos del recurso.

**Limpieza y Transformación Previa al Envío**

Pipeline de transformación para castear números vacíos a `null`, eliminar strings en blanco o transformar fechas antes de validar contra el esquema y enviar la petición HTTP.

### 3.2. Motor de Validación y Tratamiento de Errores

**Validación Multicapa: Cliente & Backend 422**

1. **Validación Cliente** (Pre-submit / OnBlur / OnChange): ejecuta el esquema tipado de Zod/Valibot.
2. **Validación Backend**: si el servidor rechaza con código 422, Crudbera Forms intercepta el error y setea `field.error` instantáneamente en los inputs afectados, limpiándolos en cuanto el usuario vuelve a escribir (dirty trigger).

### 3.3. Rendimiento y Headless Register

**Arquitectura basada en Observables / Señales**

El estado de cada campo se aísla para evitar re-renderizar todo el árbol de componentes cuando un único input cambia de valor. Provee helpers agnósticos (`register('fieldName')`) que devuelven los listeners (`onChange`, `onBlur`, `value`) listos para cualquier tag `<input>` o componente personalizado.

## Casos de Uso

### UCB-01: Formulario de Creación con Validación Zod y Envío CRUD

Crea un nuevo registro vinculando el formulario directamente al recurso tipado sin escribir funciones manuales de fetch ni manipulación de errores.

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

### UCB-02: Formulario de Edición con Dirty-Check (PATCH Parcial)

Edita un usuario existente enviando únicamente los campos que sufrieron modificaciones reales.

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

### UCB-03: Formularios con Listas Dinámicas Anidadas (Array Fields)

Gestiona colecciones de sub-entidades (por ejemplo: ítems de una factura o teléfonos de un contacto) de forma tipada y reactiva.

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

## Integración con Frameworks de UI (Adaptadores)

| Paquete Adaptador       | Primitiva / Hook Expuesto  | Ejemplo de Sintaxis en Template                                         |
| ----------------------- | -------------------------- | ----------------------------------------------------------------------- |
| `@crudbera/form-vue`    | `useCrudberaForm(options)` | `<input v-model="name.value" :aria-invalid="!!name.error" />`           |
| `@crudbera/form-react`  | `useCrudberaForm(options)` | `<input {...register('name')} />` + `{errors.name && <span>...</span>}` |
| `@crudbera/form-svelte` | `createFormRune(options)`  | `<input bind:value={$form.name} />`                                     |

## Documentación Técnica

La documentación completa de la librería se encuentra en [`docs/`](docs/README.md):

| Módulo            | Archivo                                      | Descripción                                                 |
| ----------------- | -------------------------------------------- | ----------------------------------------------------------- |
| Introducción      | [docs/introduccion.md](docs/introduccion.md) | Visión, propósito y sinergia con Crudbera Core              |
| Capacidades       | [docs/capacidades.md](docs/capacidades.md)   | Matriz de funcionalidades core                              |
| CRUD Sync         | [docs/crud-sync.md](docs/crud-sync.md)       | Sincronización con entidades CRUD (create / update / patch) |
| Validación        | [docs/validacion.md](docs/validacion.md)     | Motor de validación y errores 422                           |
| Estado y Headless | [docs/rendimiento.md](docs/rendimiento.md)   | State flow, register y arquitectura de señales              |
| Casos de Uso      | [docs/casos-de-uso.md](docs/casos-de-uso.md) | UCB-01, UCB-02 y UCB-03                                     |
| Adaptadores UI    | [docs/adaptadores.md](docs/adaptadores.md)   | Integración con Vue, React y Svelte                         |

La especificación técnica oficial original se encuentra en `especificacion_crudbera_forms.pdf` (no versionada en el repositorio).
