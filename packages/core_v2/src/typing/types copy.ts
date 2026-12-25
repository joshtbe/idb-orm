import {
    Constructor,
    IsLiteral,
    IsUnion,
    UnionToTuple,
    IsEqual,
} from "type-fest";
import {
    Dict,
    If,
    IsNull,
    IsRecord,
    IsUndefined,
    Literable,
    PartialOnUndefined,
    Primitive,
} from "../util-types";
import {
    IndexedDbStorable,
    ValidConstructors,
    WebAPIStorable,
} from "./storeable";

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
}

interface IDBSchema<T extends IndexedDbStorable = IndexedDbStorable> {
    "~type": T;
    tag: Tag;
    data: unknown;
}

interface TagDataMap extends Record<Tag, unknown> {
    [Tag.NUMBER]: never;
    [Tag.STRING]: never;
    [Tag.UNDEFINED]: never;
    [Tag.BOOLEAN]: never;
    [Tag.BIGINT]: never;
    [Tag.LITERAL]: Literable;
    [Tag.DATE]: never;
    [Tag.NULL]: never;

    [Tag.INSTANCEOF]: ValidConstructors;
    [Tag.OBJECT]: Record<string, IDBSchema>;
    [Tag.OPTIONAL]: IDBSchema;
    [Tag.REQUIRED]: IDBSchema;
    [Tag.UNION]: IDBSchema[];
    [Tag.ARRAY]: IDBSchema;
    [Tag.SET]: IDBSchema;
    [Tag.RECORD]: { key: IDBSchema<string | number>; value: IDBSchema };
    [Tag.MAP]: { key: IDBSchema; value: IDBSchema };
}
