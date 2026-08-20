# 1. Introducción

## Visión y Propósito

Crudbera Forms es el motor headless de gestión de formularios de la suite Crudbera. Su misión es eliminar el código repetitivo (_boilerplate_) entre la definición de contratos de API, la validación cliente/servidor, el seguimiento granular del estado del formulario y la ejecución directa de mutaciones CRUD (Creación, Actualización y Modificación Parcial / Patch).

Diseñado bajo una arquitectura puramente desacoplada del DOM, Crudbera Forms gestiona el ciclo de vida de los campos mediante un modelo de suscripciones reactivas ligeras, permitiendo ser consumido directamente por cualquier framework de UI (Vue Composables, React Hooks, Svelte Runes, Web Components o Angular Signals) sin re-renders innecesarios.

## Sinergia Nativa con Crudbera Core

A diferencia de librerías genéricas de formularios (como React Hook Form o VeeValidate), Crudbera Forms reconoce inherentemente entidades CRUD:

- **Mapeo automático de errores HTTP 422** del backend a los campos correspondientes.
- **Gestión de flags de concurrencia optimista** (ETag / 409).
- **Detección de cambios únicamente en campos modificados** (dirty fields patch payload).

## Siguiente: Capacidades

Continúa con la [matriz de capacidades](capacidades.md).
