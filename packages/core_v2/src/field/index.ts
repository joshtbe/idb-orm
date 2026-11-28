import { PrimaryKey, PrimaryKeyFields } from "./primary-key";
import { Relation } from "./relation";
import { ScalarField, ScalarFields } from "./scalar";

export type ValidFieldItem = ScalarField | PrimaryKey | (() => Relation<any>);
export type ValidField = Record<string, ValidFieldItem>;

export type RelationFields<T> = Exclude<keyof T, ReferencableFields<T>>;

export type ReferencableFields<T> = PrimaryKeyFields<T> | ScalarFields<T>;
export * from "./primary-key";
export * from "./relation";
export * from "./scalar";
