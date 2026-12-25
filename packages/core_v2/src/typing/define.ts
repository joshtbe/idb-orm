import { Tag, Schema, Tagged } from "./types";
import { Dict, Literable, RemoveNeverValues } from "../util-types";
import { IndexedDbStorable } from "./storeable";
import { Constructor } from "type-fest";

function helper<T extends IndexedDbStorable>(
    obj: RemoveNeverValues<Omit<Schema<T>, "~type">>,
): Schema<T> {
    return obj as Schema<T>;
}

export default {
    // "Primitive" types
    number() {
        return helper<number>({ tag: Tag.NUMBER });
    },
    string() {
        return helper<string>({ tag: Tag.STRING });
    },
    boolean() {
        return helper<boolean>({ tag: Tag.BOOLEAN });
    },
    null() {
        return helper<null>({ tag: Tag.NULL });
    },
    undefined() {
        return helper<undefined>({ tag: Tag.UNDEFINED });
    },
    bigint() {
        return helper<bigint>({ tag: Tag.BIGINT });
    },
    date() {
        return helper<Date>({ tag: Tag.DATE });
    },
    literal<const T extends Literable>(value: T) {
        return {
            tag: Tag.LITERAL,
            data: { value },
        } as Tagged<T, Tag.LITERAL, { value: T }>;
    },

    // Complex types
    array<T extends IndexedDbStorable>(of: Tagged<T, any, any>) {
        return {
            tag: Tag.ARRAY,
            data: of,
        } as Schema<T[]>;
    },
    set<T extends IndexedDbStorable>(of: Tagged<T, any, any>) {
        return {
            tag: Tag.SET,
            data: of,
        } as Schema<Set<T>>;
    },
    map<K extends IndexedDbStorable, V extends IndexedDbStorable>(
        key: Tagged<K, any, any>,
        value: Tagged<V, any, any>,
    ) {
        return {
            tag: Tag.MAP,
            data: {
                key,
                value,
            },
        } as Schema<Map<K, V>>;
    },
    record<K extends string | number, V extends IndexedDbStorable>(
        key: Tagged<K, any, any>,
        value: Tagged<V, any, any>,
    ) {
        return {
            tag: Tag.RECORD,
            data: {
                key,
                value,
            },
        } as Schema<Record<K, V>>;
    },
    object<T extends Dict<IndexedDbStorable>>(props: {
        [K in keyof T]: Tagged<T[K], any, any>;
    }) {
        return {
            tag: Tag.OBJECT,
            data: props,
        } as Schema<T>;
    },
    union<const T extends Tagged<any, any, any>[]>(options: T) {
        return {
            tag: Tag.UNION,
            data: options,
        } as unknown as Schema<T[number]["~type"]>;
    },
    instanceOf<T extends IndexedDbStorable>(ctor: Constructor<T>) {
        return {
            tag: Tag.INSTANCEOF,
            data: ctor,
        } as Tagged<T, Tag.INSTANCEOF, typeof ctor>;
    },
    optional<T extends IndexedDbStorable>(of: Tagged<T, any, any>) {
        return this.union([this.undefined(), of]);
    },
};
