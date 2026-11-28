/**
 * Extracts the string keys of an object
 */
export type Keyof<T extends Record<any, any>> = Extract<keyof T, string>;

export type Arrayable<T> = T | T[];
export type IsNever<T> = [T] extends [never] ? true : false;
export type Promisable<T> = T | Promise<T>;
export type NoUndefined<T> = Exclude<T, undefined>;
export type Extends<T, K> = T extends K ? true : false;
export type And<T, K> = T extends true
    ? K extends true
        ? true
        : false
    : false;
export type Or<T, K> = T extends true ? true : K extends true ? true : false;

export type MakeOptional<B extends boolean, T> = B extends true
    ? T | undefined
    : T;

export type MakeRequired<B extends boolean, T> = B extends true
    ? NonNullable<T>
    : T;

export type Simplify<T> = {
    [K in keyof T]: T[K];
} & {};

export type MakeArray<B extends boolean, T> = B extends true ? T[] : T;
export type MakeArrayable<B extends boolean, T> = B extends true
    ? Arrayable<T>
    : T;

export type If<Type extends boolean, IfBranch, ElseBranch> =
    IsNever<Type> extends true
        ? ElseBranch
        : Type extends true
          ? IfBranch
          : ElseBranch;

export type RemoveNeverValues<T extends object> = {
    [K in keyof T as T[K] extends never ? never : K]: T[K];
};

/**
 * A type representing a dictionary from string to some type
 */
export type Dict<T = unknown> = Record<string, T>;

export type PartialRecord<K extends symbol | number | string, V> = {
    [Q in K]?: V;
};

export type MaybeGenerator<T> = T | (() => T);

type UndefinedKeys<T extends Dict> = {
    [K in Keyof<T>]: undefined extends T[K] ? K : never;
}[Keyof<T>];

type Optional<T extends Dict> = Partial<Pick<T, UndefinedKeys<T>>>;
type Required<T extends Dict> = Omit<T, UndefinedKeys<T>>;

export type PartialOnUndefined<T extends Dict> = Required<T> & Optional<T>;

export type SetKeysPartial<T extends object, P extends keyof T> = Simplify<
    Omit<T, P> & Partial<Pick<T, P>>
>;

/**
 * Types that can be resolved to specific boolean values
 */
export type BooleanLike = boolean | undefined | null | 0 | "";

export type Literable = string | number | bigint | boolean | null | undefined;

export type SinglularKey<T extends Record<string, any>> = {
    [K in keyof T]: { [P in K]: T[P] } & {
        [Q in Exclude<keyof T, K>]?: never;
    };
}[keyof T];

export type Ctor<T> = new (...args: any[]) => T;

/**
 * Removes the readonly from object properties
 */
export type Writeable<T> = { -readonly [K in keyof T]: T[K] };

export type DeepWriteable<T> = {
    -readonly [K in keyof T]: DeepWriteable<T[K]>;
};

/**
 * Essentially a dictionary but it must include the keys specified by the first argument
 */
export type RequiredKey<K extends PropertyKey, V = unknown> = {
    [P in K]: V;
} & Record<PropertyKey, V>;

export interface IDBCursorWithType<T = any> extends IDBCursorWithValue {
    readonly value: T;
}

export type Primitive = string | number | boolean | bigint | null | undefined;

export type Merge<Destination, Source> = Simplify<
    {
        [Key in keyof Destination as Key extends keyof Source
            ? never
            : Key]: Destination[Key];
    } & Source
>;

export type IsType<T, U> =
    (<G>() => G extends T ? 1 : 2) extends <G>() => G extends U ? 1 : 2
        ? true
        : false;

export type IsAny<T> = 0 extends 1 & T ? true : false;
export type IsUndefined<T> = [T] extends [undefined] ? true : false;
export type IsDefined<T> = [T] extends [undefined] ? false : true;
export type IsNull<T> = [T] extends [null] ? true : false;
export type IsUnknown<T> = unknown extends T // `T` can be `unknown` or `any`
    ? IsNull<T> extends false // `any` can be `null`, but `unknown` can't be
        ? true
        : false
    : false;

export type RequireNone<KeysType extends PropertyKey> = Partial<
    Record<KeysType, never>
>;

export type IfNotAnyOrNever<
    T,
    Cases extends { ifNot: unknown; ifAny?: unknown; ifNever?: unknown },
> =
    IsAny<T> extends true
        ? "ifAny" extends keyof Cases
            ? Cases["ifAny"]
            : any
        : IsNever<T> extends true
          ? "ifNever" extends keyof Cases
              ? Cases["ifNever"]
              : never
          : Cases["ifNot"];

export type Not<T extends boolean> = If<T, false, true>;

export type UnWrapFunctions<T> = {
    [K in keyof T]: T[K] extends () => infer R ? R : T[K];
};

export type DefinedGenerator<T> =
    T extends MaybeGenerator<infer R>
        ? MaybeGenerator<Exclude<R, undefined>>
        : MaybeGenerator<Exclude<T, undefined>>;

export type UnknownDefault<T, E, V extends E> = If<
    IsUnknown<T>,
    V,
    T extends E ? T : V
>;

export type FalseDefault<T> = UnknownDefault<T, boolean, false>;

export type GlobalThis<K extends keyof typeof globalThis> =
    (typeof globalThis)[K];
