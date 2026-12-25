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
import { IndexedDbStorable, ValidConstructors } from "./storeable";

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

type PrimtiveToTag<T extends Primitive | Date> = T extends number
    ? Tag.NUMBER
    : T extends string
      ? Tag.STRING
      : T extends boolean
        ? Tag.BOOLEAN
        : T extends bigint
          ? Tag.BIGINT
          : T extends Date
            ? Tag.DATE
            : If<IsNull<T>, Tag.NULL, If<IsUndefined<T>, Tag.UNDEFINED, never>>;

interface TagDef<T extends IndexedDbStorable, TTag extends Tag> {
    "~type": T;
    tag: TTag;
}

export interface Tagged<
    T extends IndexedDbStorable,
    TTag extends Tag,
    Data extends object = never,
> extends TagDef<T, TTag> {
    data: Data extends never ? undefined : Data;
}

type IsBoolean<T> =
    Extract<T, boolean> extends boolean
        ? Extract<T, boolean> extends true
            ? false
            : Extract<T, boolean> extends false
              ? false
              : true
        : false;

type _T2<T> = T extends IndexedDbStorable
    ? If<
          IsLiteral<T>,
          Tagged<T, Tag.LITERAL, { value: T }>,
          T extends Primitive | Date
              ? Tagged<T, PrimtiveToTag<T>, never>
              : T extends Array<infer TEl>
                ? Tagged<
                      TEl[] extends IndexedDbStorable ? TEl[] : never,
                      Tag.ARRAY,
                      Schema<TEl>
                  >
                : T extends Set<infer TEl>
                  ? Tagged<
                        Set<TEl extends IndexedDbStorable ? TEl : never>,
                        Tag.SET,
                        Schema<TEl>
                    >
                  : T extends Map<infer TKey, infer TVal>
                    ? Tagged<
                          Map<TKey, TVal> extends IndexedDbStorable
                              ? Map<TKey, TVal>
                              : never,
                          Tag.MAP,
                          {
                              key: Schema<TKey>;
                              value: Schema<TVal>;
                          }
                      >
                    : T extends InstanceType<ValidConstructors>
                      ? Tagged<T, Tag.INSTANCEOF, Constructor<T>>
                      : T extends object
                        ? If<
                              IsRecord<T>,
                              T extends Record<infer TKey, infer TVal>
                                  ? Tagged<
                                        T,
                                        Tag.RECORD,
                                        {
                                            key: Schema<TKey>;
                                            value: Schema<TVal>;
                                        }
                                    >
                                  : never,
                              Tagged<
                                  PartialOnUndefined<T>,
                                  Tag.OBJECT,
                                  {
                                      [K in keyof T]: Schema<T[K]>;
                                  }
                              >
                          >
                        : never
      >
    : never;

type InterceptBoolean<T> = If<
    IsBoolean<T>,
    Tagged<boolean, Tag.BOOLEAN> | _T2<Exclude<T, boolean>>,
    _T2<T>
>;

export type Schema<T> = If<
    IsUnion<T>,
    If<
        IsEqual<T, boolean>,
        Tagged<boolean, Tag.BOOLEAN>,
        Tagged<
            T extends IndexedDbStorable ? T : never,
            Tag.UNION,
            UnionToTuple<InterceptBoolean<T>>
        >
    >,
    _T2<T>
>;

export type AnyTag = Tagged<IndexedDbStorable, any, any>;

export type AllValidTags =
    | Tagged<IndexedDbStorable[], Tag.ARRAY, AnyTag>
    | Tagged<Set<IndexedDbStorable>, Tag.SET, AnyTag>
    | Tagged<
          Map<IndexedDbStorable, IndexedDbStorable>,
          Tag.MAP,
          {
              key: AnyTag;
              value: AnyTag;
          }
      >
    | Tagged<
          Record<string | number, IndexedDbStorable>,
          Tag.RECORD,
          {
              key: AnyTag;
              value: AnyTag;
          }
      >
    | Tagged<IndexedDbStorable[], Tag.UNION, AnyTag[]>
    | Tagged<IndexedDbStorable, Tag.INSTANCEOF, ValidConstructors>
    | Tagged<Dict<IndexedDbStorable>, Tag.OBJECT, Dict<AnyTag>>
    | Tagged<number, Tag.NUMBER, never>
    | Tagged<string, Tag.STRING, never>
    | Tagged<Date, Tag.DATE, never>
    | Tagged<bigint, Tag.BIGINT, never>
    | Tagged<null, Tag.NULL, never>
    | Tagged<undefined, Tag.UNDEFINED, never>
    | Tagged<Literable, Tag.LITERAL, { value: Literable }>
    | Tagged<boolean, Tag.BOOLEAN, never>;
