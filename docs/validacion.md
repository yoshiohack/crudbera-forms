# 3.2. Motor de Validación y Tratamiento de Errores

## Validación Multicapa: Cliente & Backend 422

Crudbera Forms implementa validación en dos capas complementarias:

### 1. Validación Cliente

Ejecuta el esquema tipado de Zod/Valibot (Standard Schema) en distintos triggers:

- **Pre-submit**: antes de enviar la petición HTTP.
- **OnBlur**: al abandonar un campo.
- **OnChange**: al escribir en un campo.

Soporta validación **síncrona y asíncrona** sin necesidad de adaptadores para Zod, Valibot y ArkType.

### 2. Validación Backend (Error Ingestion 422)

Si el servidor rechaza la petición con código **422**:

1. Crudbera Forms intercepta el error normalizado (`CrudValidationError`, compatible con RFC 7807, Laravel y NestJS).
2. Setea `field.error` **instantáneamente** en los inputs afectados.
3. Los errores se **limpian en cuanto el usuario vuelve a escribir** (dirty trigger).

## Flujo de errores

```mermaid
graph LR
    A[Cliente escribe] --> B{¿Validación cliente?}
    B -->|Error| C[field.error set en el campo]
    B -->|OK| D[Submit HTTP]
    D --> E{¿Respuesta 422?}
    E -->|Sí| F[Ingesta CrudValidationError]
    F --> C
    E -->|No| G[Exitoso]
```
