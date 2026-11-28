import { Constructor } from "type-fest";
import { Literable, PartialOnUndefined } from "../util-types";
import { IndexedDbStorable } from "./storeable";

export const enum Tag {
    LITERAL,
    NUMBER,
    STRING,
    NULL,
    UNDEFINED,
    BOOLEAN,
    BIGINT,
    DATE,

    ARRAY,
    SET,
    MAP,
    RECORD,
    OBJECT,
    INSTANCEOF,
    UNION,
    OPTIONAL,
    REQUIRED,
    ANY,
}

export interface TypeTag<
    Resolve extends IndexedDbStorable = IndexedDbStorable,
> {
    /**
     * THIS IS A TYPE-ONLY FIELD, IT HAS NO RUNTIME VALUE
     * @private
     */
    "~type": Resolve;
    tag: Tag;
}

export interface LiteralType<
    T extends Literable = Literable,
> extends TypeTag<T> {
    tag: Tag.LITERAL;
    value: T;
}

export interface AnyType extends TypeTag<any> {
    tag: Tag.ANY;
}

export interface ArrayType<T extends TypeTag = TypeTag> extends TypeTag<
    Array<T["~type"]>
> {
    tag: Tag.ARRAY;
    of: T;
}

export interface SetType<T extends TypeTag = TypeTag> extends TypeTag<
    Set<T["~type"]>
> {
    tag: Tag.SET;
    of: T;
}

export interface MapType<
    K extends TypeTag = TypeTag,
    V extends TypeTag = TypeTag,
> extends TypeTag<Map<K["~type"], V["~type"]>> {
    tag: Tag.MAP;
    key: K;
    value: V;
}

export interface InstanceOfType<
    T extends IndexedDbStorable = IndexedDbStorable,
> extends TypeTag<T> {
    tag: Tag.INSTANCEOF;
    ctor: Constructor<T>;
}

// Primitive Types
export interface NumberType extends TypeTag<number> {
    tag: Tag.NUMBER;
}
export interface StringType extends TypeTag<string> {
    tag: Tag.STRING;
}
export interface NullType extends TypeTag<null> {
    tag: Tag.NULL;
}
export interface UndefinedType extends TypeTag<undefined> {
    tag: Tag.UNDEFINED;
}
export interface BooleanType extends TypeTag<boolean> {
    tag: Tag.BOOLEAN;
}
export interface BigintType extends TypeTag<bigint> {
    tag: Tag.BIGINT;
}
export interface DateType extends TypeTag<Date> {
    tag: Tag.DATE;
}

export interface RecordType<
    K extends StringType | NumberType = StringType | NumberType,
    V extends TypeTag = TypeTag,
> extends TypeTag<Record<K["~type"], V["~type"]>> {
    tag: Tag.RECORD;
    key: K;
    value: V;
}

export interface ObjectType<
    T extends Record<string, TypeTag> = Record<string, TypeTag>,
> extends TypeTag<PartialOnUndefined<{ [K in keyof T]: T[K]["~type"] }>> {
    tag: Tag.OBJECT;
    props: T;
}

export interface UnionType<
    T extends readonly TypeTag[] = TypeTag[],
> extends TypeTag<T[number]["~type"]> {
    tag: Tag.UNION;
    options: T;
}
export interface OptionalType<T extends TypeTag = TypeTag> extends TypeTag<
    T["~type"] | undefined
> {
    tag: Tag.OPTIONAL;
    of: T;
}

export interface RequiredType<T extends TypeTag = TypeTag> extends TypeTag<
    Exclude<T["~type"], undefined>
> {
    tag: Tag.REQUIRED;
    of: T;
}

export type ValidType =
    | ArrayType
    | SetType
    | MapType
    | InstanceOfType
    | NumberType
    | StringType
    | NullType
    | UndefinedType
    | BooleanType
    | BigintType
    | DateType
    | RecordType
    | ObjectType
    | OptionalType
    | RequiredType
    | UnionType
    | AnyType
    | LiteralType;
