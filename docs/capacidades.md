# 2. Matriz de Capacidades y Funcionalidades Core

| Módulo / Feature | Categoría | Descripción Técnica y Alcance |
|---|---|---|
| Direct Resource Binding | CRUD SYNC | Vinculación directa a un `CrudResource`. Métodos automáticos `submit()` que discriminan internamente si ejecutan `create()`, `update()` o `patch()` según la presencia del identificador. |
| Differential Payload (Dirty Patch) | CRUD SYNC | Capacidad de extraer y enviar al backend únicamente los campos modificados (`dirtyValues`), optimizando el tráfico de red y previniendo sobreescrituras en operaciones PATCH. |
| Standard Schema Validation | VALIDACIÓN | Validación asíncrona y síncrona en cliente utilizando el estándar unificado Standard Schema (compatible sin adaptadores con Zod, Valibot y ArkType). |
| Server Error Ingestion (422) | VALIDACIÓN | Ingesta transparente de errores de validación normalizados desde `CrudValidationError` (RFC 7807, Laravel, NestJS), distribuyéndolos en el árbol de campos sin intervención manual. |
| Granular State Engine | STATE FLOW | Seguimiento granular a nivel de campo y formulario: `isDirty`, `isTouched`, `isValid`, `isValidating`, `isSubmitting`, `submitCount` y `errors`. |
| Nested & Dynamic Arrays | STATE FLOW | Manejo completo de estructuras anidadas profundas y colecciones dinámicas (`useFieldArray`: `append`, `prepend`, `remove`, `swap`, `move`, `insert`). |
| Draft Auto-Persistence | OFFLINE | Guardado automático de borradores en almacenamiento local (Storage Adapter / IndexedDB) con debounce configurable y recuperación ante recarga de página. |
| Headless UI Adapters | FRAMEWORK UI | Generador de bindings universales para componentes (`register(field)`, `bindInput()`) y adaptadores para Vue 3 (`useForm`) y React (`useCrudberaForm`). |
