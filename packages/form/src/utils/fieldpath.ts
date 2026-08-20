export type FieldPath<T> =
  T extends ReadonlyArray<infer U>
    ? `${number}` | `${number}.${FieldPath<U>}`
    : T extends object
      ? {
          [K in keyof T]-?: K extends string | number
            ? T[K] extends (...args: never[]) => unknown
              ? never
              : `${K}` | `${K}.${FieldPath<T[K]>}`
            : never;
        }[keyof T]
      : never;

export type FieldPathValue<T, P extends FieldPath<T>> =
  P extends `${infer K}.${infer R}`
    ? T extends ReadonlyArray<infer U>
      ? K extends `${number}`
        ? R extends FieldPath<U>
          ? FieldPathValue<U, R>
          : never
        : never
      : K extends keyof T
        ? R extends FieldPath<T[K]>
          ? FieldPathValue<T[K], R>
          : never
        : never
    : T extends ReadonlyArray<infer U>
      ? P extends `${number}`
        ? U
        : never
      : P extends keyof T
        ? T[P]
        : never;

export type FieldArrayName<T> = {
  [K in keyof T]-?: T[K] extends ReadonlyArray<unknown>
    ? T[K] extends ReadonlyArray<infer U>
      ? K extends string
        ? U extends object
          ? K
          : K
        : never
      : never
    : never;
}[keyof T];

export type FieldArrayItem<T, N extends FieldArrayName<T>> =
  T[N] extends ReadonlyArray<infer U> ? U : never;
