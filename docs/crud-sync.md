# 3.1. Sincronización Automática con Entidades CRUD

## Modos de Operación: Create vs. Edit (Patch)

El formulario acepta una instancia de `CrudResource` y opcionalmente un ID o entidad inicial.

- Si existe un **ID**, el formulario puede **precargar los datos** con `resource.getById(id)`, rellenar los valores por defecto y marcar el formulario como **listo**.
- Al llamar a `form.submit()`, despacha automáticamente la operación adecuada con los **tipos estrictos del recurso**:
  - `create()` si no hay identificador.
  - `update()` o `patch()` si existe identificador (según la estrategia del recurso y la configuración del formulario).

### Configuración relevante

| Opción            | Tipo                   | Descripción                                               |
| ----------------- | ---------------------- | --------------------------------------------------------- |
| `resource`        | `CrudResource`         | Recurso tipado vinculado al formulario.                   |
| `mode`            | `'create' \| 'edit'`   | Modo de operación del formulario.                         |
| `id`              | `string \| number`     | Identificador de la entidad a editar.                     |
| `loadInitialData` | `boolean`              | Ejecuta `resource.getById(id)` automáticamente al montar. |
| `patchOnlyDirty`  | `boolean`              | Envía solo los campos modificados (dirty patch).          |
| `onConflict`      | `(serverData) => void` | Resuelve conflictos de concurrencia (ETag / 409).         |

## Limpieza y Transformación Previa al Envío

Pipeline de transformación para normalizar los valores antes de validar contra el esquema y enviar la petición HTTP:

- Castear **números vacíos** a `null`.
- Eliminar **strings en blanco**.
- Transformar **fechas** al formato esperado por el backend.
