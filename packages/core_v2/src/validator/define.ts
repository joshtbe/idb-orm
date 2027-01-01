import { Tag, IDBSchema, TagDataMap, IDBSchemaInput } from "./schema";
import { If, IsNever, Literable } from "../typing/util-types";
import { IDBDict, IndexedDbStorable, ValidConstructors } from "./storeable";

function helper<
    TTag extends Tag,
    TIn extends IndexedDbStorable,
    TOut extends IndexedDbStorable = TIn,
>(
    tag: TTag,
    ...args: If<IsNever<TagDataMap[TTag]>, [], [TagDataMap[TTag]]>
): IDBSchemaInput<TIn, TOut> {
    return { tag, data: args[0] };
}

export default {
    // "Primitive" types
    number() {
        return helper<Tag.NUMBER, number>(Tag.NUMBER);
    },
    string() {
        return helper<Tag.STRING, string>(Tag.STRING);
    },
    boolean() {
        return helper<Tag.BOOLEAN, boolean>(Tag.BOOLEAN);
    },
    null() {
        return helper<Tag.NULL, null>(Tag.NULL);
    },
    undefined() {
        return helper<Tag.UNDEFINED, undefined>(Tag.UNDEFINED);
    },
    bigint() {
        return helper<Tag.BIGINT, bigint>(Tag.BIGINT);
    },
    date() {
        return helper<Tag.DATE, Date>(Tag.DATE);
    },
    literal<const T extends Literable>(value: T) {
        return helper<Tag.LITERAL, T>(Tag.LITERAL, value);
    },

    // Complex types
    array<T extends IndexedDbStorable>(of: IDBSchema<T>) {
        return helper<Tag.ARRAY, T[]>(Tag.ARRAY, of);
    },
    set<T extends IndexedDbStorable>(of: IDBSchema<T>) {
        return helper<Tag.SET, Set<T>>(Tag.SET, of);
    },
    map<K extends IndexedDbStorable, V extends IndexedDbStorable>(
        key: IDBSchema<K>,
        value: IDBSchema<V>,
    ) {
        return helper<Tag.MAP, Map<K, V>>(Tag.MAP, {
            key,
            value,
        });
    },
    record<K extends string | number, V extends IndexedDbStorable>(
        key: IDBSchema<K>,
        value: IDBSchema<V>,
    ) {
        return helper<Tag.RECORD, Record<K, V>>(Tag.RECORD, {
            key,
            value,
        });
    },
    object<T extends IDBDict>(props: {
        [K in keyof T]: IDBSchema<T[K]>;
    }) {
        return helper<Tag.OBJECT, T>(Tag.OBJECT, props);
    },
    union<const T extends IDBSchema[]>(options: T) {
        return helper<Tag.UNION, T[number]["~type"]>(Tag.UNION, options);
    },
    instanceOf<T extends ValidConstructors>(ctor: T) {
        return helper<
            Tag.INSTANCEOF,
            Extract<InstanceType<T>, IndexedDbStorable>
        >(Tag.INSTANCEOF, ctor);
    },
    optional<T extends IndexedDbStorable>(of: IDBSchema<T>) {
        return this.union([new IDBSchema(this.undefined()), of]);
    },
    nullable<T extends IndexedDbStorable>(of: IDBSchema<T>) {
        return this.union([new IDBSchema(this.null()), of]);
    },
    required<T extends IndexedDbStorable>(of: IDBSchema<T>) {
        return helper<Tag.REQUIRED, NonNullable<T>>(Tag.REQUIRED, of);
    },
    default<T extends IndexedDbStorable>(of: IDBSchema<T>) {
        return helper<Tag.DEFAULT, T | undefined, T>(Tag.DEFAULT, of);
    },
};
