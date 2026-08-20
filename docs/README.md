# Documentación Técnica — Crudbera Forms

Documentación oficial de la librería `@crudbera/form` según la Especificación Técnica v1.0.0.

## Índice

| Módulo                 | Archivo                                          | Descripción                                                 |
| ---------------------- | ------------------------------------------------ | ----------------------------------------------------------- |
| Introducción           | [introduccion.md](introduccion.md)               | Visión, propósito y sinergia con Crudbera Core              |
| Capacidades            | [capacidades.md](capacidades.md)                 | Matriz de funcionalidades core                              |
| CRUD Sync              | [crud-sync.md](crud-sync.md)                     | Sincronización con entidades CRUD (create / update / patch) |
| Validación             | [validacion.md](validacion.md)                   | Motor de validación y errores 422                           |
| Estado y Headless      | [rendimiento.md](rendimiento.md)                 | State flow, register y arquitectura de señales              |
| Casos de Uso           | [casos-de-uso.md](casos-de-uso.md)               | UCB-01, UCB-02 y UCB-03                                     |
| Adaptadores UI         | [adaptadores.md](adaptadores.md)                 | Integración con Vue, React y Svelte                         |
| Plan de Implementación | [implementation-plan.md](implementation-plan.md) | Estado de fases y estructura del core                       |

## Información del Paquete

| Paquete          | Target / Core              | Validación                    | Estado                |
| ---------------- | -------------------------- | ----------------------------- | --------------------- |
| `@crudbera/form` | TypeScript / Crudbera Core | Standard Schema (Zod/Valibot) | Especificación v1.0.0 |
