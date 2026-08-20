# Plan de Implementación — Crudbera Forms Core

Documento vivo del plan de implementación de `@crudbera/form` según la Especificación Técnica v1.0.0.

## Decisiones de arquitectura

- **Monorepo pnpm workspaces**: `packages/form` (core) + `packages/form-vue`, `packages/form-react`, `packages/form-svelte` (adaptadores).
- **Runtime**: Browser + Node, build dual ESM/CJS con declaraciones de tipos.
- **Validación**: Standard Schema (`@standard-schema/spec`) — compatible con Zod 4, Valibot y ArkType sin adaptadores.
- **Estado**: motor reactivo de señales/observables por campo, desacoplado del DOM.

## Fases

| Fase                       | Alcance                       | Entregables                                                                                                                                                                                                           | Estado                   |
| -------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **0. Scaffolding**         | Monorepo, tooling             | `pnpm-workspace.yaml`, `tsconfig.base.json`, `tsup`, Vitest, ESLint, Prettier, CI                                                                                                                                     | ✅ Completada            |
| **1. Motor reactivo**      | `createForm`, estado granular | Store de señales por campo; `register`, `bindInput`, `subscribe`, `setValue`, `reset`, `submit`; flags `isDirty`, `isTouched`, `isValid`, `isValidating`, `isSubmitting`, `submitCount`, `errors`; `FieldPath` tipado | ✅ Completada            |
| **2. Validación**          | Standard Schema               | Validación sync/async multicapa (`onChange`, `onBlur`, `pre-submit`)                                                                                                                                                  | ✅ Completada            |
| **3. CRUD Sync**           | `CrudResource`, `submit`      | Dispatch automático create/update/patch; `loadInitialData`; pipeline de transformación; `dirtyValues` / `patchOnlyDirty`; ingesta de errores 422                                                                      | ✅ Completada            |
| **4. Arrays dinámicos**    | `createFieldArray`            | `fields`, `append`, `prepend`, `remove`, `swap`, `move`, `insert`; paths anidados                                                                                                                                     | ✅ Completada            |
| **5. Draft persistence**   | Storage adapter               | Auto-guardado con debounce y recovery (localStorage/IndexedDB)                                                                                                                                                        | ✅ Completada            |
| **6. Tests**               | Vitest                        | Unitarios por subsistema + integración de UCB-01/02/03                                                                                                                                                                | ✅ Completada (40 tests) |
| **7. Build y publicación** | Empaquetado                   | ESM/CJS, exports en `package.json`, tipos                                                                                                                                                                             | ✅ Completada            |
| **8. Adaptadores UI** | Vue / React / Svelte / Angular | `@crudbera/form-vue` (`useCrudberaForm` + `register` reactivo), `@crudbera/form-react` (`useCrudberaForm` + `useSyncExternalStore`), `@crudbera/form-svelte` (`createFormRune` con runes), `@crudbera/form-angular` (`useCrudberaForm` con Signals) | ✅ Completada |

## Estructura del core

```
packages/form/
├── src/
│   ├── index.ts
│   ├── types.ts                 # FormConfig, FieldState, FieldArray, etc.
│   ├── reactives/               # señales / store observable
│   │   ├── signal.ts
│   │   └── store.ts
│   ├── core/
│   │   ├── createForm.ts
│   │   ├── field.ts             # registro y estado de campo
│   │   └── fieldArray.ts        # createFieldArray
│   ├── validation/
│   │   ├── schema.ts            # Standard Schema integration
│   │   └── errors.ts
│   ├── crud/
│   │   ├── resource.ts          # CrudResource<T>
│   │   ├── submit.ts            # dispatch create/update/patch
│   │   ├── transform.ts         # pipeline de limpieza
│   │   └── http422.ts           # CrudValidationError ingestion
│   └── storage/
│       └── draft.ts             # StorageAdapter + debounce
└── test/
    ├── unit/...
    └── integration/ucb*.test.ts
```

## Criterios de "done"

- Tipos estrictos sin `any` en la API pública.
- Los 3 casos de uso de la especificación pasan como tests.
- Build dual ESM/CJS correcto.
- Sin dependencias de UI en el core.
