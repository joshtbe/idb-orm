import { Primitive, RemoveNeverValues } from "../typing/util-types";
import { IndexedDbStorable, ValidPrimaryKey } from "../validator";
import { PrimaryKey, PrimaryKeyFields } from "./primary-key";
import { Relation, RelationColumnType } from "./relation";
import { ScalarField, ScalarFields } from "./scalar";

export type ValidFieldItem =
    | ScalarField<IndexedDbStorable>
    | PrimaryKey
    | (() => Relation<any>);
export type ValidField = Record<string, ValidFieldItem>;

export type OnlyValidPrimaryKeys<T extends IndexedDbStorable> =
    T extends ValidPrimaryKey ? T : never;

export type FieldType<T extends ValidFieldItem> =
    T extends PrimaryKey<infer D>
        ? D["type"]
        : T extends ScalarField<infer D, any>
          ? D
          : T extends Relation<infer D> | (() => Relation<infer D>)
            ? D["to"]["~type"]
            : IndexedDbStorable;

export type RelationFields<T> = Exclude<keyof T, ReferencableFields<T>> &
    string;

export type ReferencableFields<T> = (PrimaryKeyFields<T> | ScalarFields<T>) &
    string;

export type PrimitiveFields<T extends ValidField> = RemoveNeverValues<{
    [K in keyof T]: (T[K] extends ScalarField<infer D, any>
        ? D
        : T[K] extends PrimaryKey<infer D>
          ? D["type"]
          : T[K] extends Relation<infer D> | (() => Relation<infer D>)
            ? RelationColumnType<D>
            : never) &
        (Primitive | Date);
}>;

export * from "./primary-key";
export * from "./relation";
export * from "./scalar";
