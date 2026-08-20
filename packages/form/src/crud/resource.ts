import type { StandardSchemaV1 } from '@standard-schema/spec';
import type { CrudResource, MaybePromise } from '../types';

export interface CreateResourceConfig<T> {
  getById(id: string | number): MaybePromise<T>;
  create(data: T): MaybePromise<T>;
  update?(id: string | number, data: T): MaybePromise<T>;
  patch?(id: string | number, data: Partial<T>): MaybePromise<T>;
  schemas?: {
    create?: StandardSchemaV1<T>;
    update?: StandardSchemaV1<T>;
  };
}

export function createResource<T>(config: CreateResourceConfig<T>): CrudResource<T> {
  return {
    getById: config.getById,
    create: config.create,
    update: config.update,
    patch: config.patch,
    schemas: config.schemas
  };
}
