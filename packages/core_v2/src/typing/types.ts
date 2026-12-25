import { Dict, Literable, Primitive } from "../util-types";
import { entries } from "../utils";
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

export interface IDBSchemaDef<T extends IndexedDbStorable = IndexedDbStorable> {
    "~type": T;
    tag: Tag;
    data: unknown;
}

export class IDBSchema<
    T extends IndexedDbStorable = IndexedDbStorable,
> implements IDBSchema<T> {
    /**
     * THIS IS A TYPE-ONLY FIELD IT DOES NOT EXIST AT RUNTIME
     */
    declare readonly "~type": T;
    constructor(
        readonly tag: Tag,
        readonly data: unknown,
    ) {}

    isPrimitive(): this is IDBSchema<Primitive> {
        switch (this.tag) {
            case Tag.BIGINT:
            case Tag.BOOLEAN:
            case Tag.DATE:
            case Tag.NULL:
            case Tag.NUMBER:
            case Tag.STRING:
            case Tag.UNDEFINED:
            case Tag.LITERAL:
                return true;
            default:
                return false;
        }
    }

    toString() {
        switch (this.tag) {
            case Tag.LITERAL:
                return String(this.data);
            case Tag.BIGINT:
                return "bigint";
            case Tag.BOOLEAN:
                return "boolean";
            case Tag.STRING:
                return "string";
            case Tag.NUMBER:
                return "number";
            case Tag.NULL:
                return "null";
            case Tag.UNDEFINED:
                return "undefined";
            case Tag.DATE:
                return "Date";
            case Tag.ARRAY:
                return `Array<${this.data}>`;
            case Tag.SET:
                return `Set<${this.data}>`;
            case Tag.MAP: {
                const { key, value } = this.data as TagDataMap[typeof this.tag];
                return `Map<${key}, ${value}>`;
            }
            case Tag.RECORD: {
                const { key, value } = this.data as TagDataMap[typeof this.tag];
                return `Record<${key}, ${value}>`;
            }
            case Tag.INSTANCEOF:
                return `InstanceOf<${(this.data as TagDataMap[typeof this.tag]).name}>`;
            case Tag.OBJECT:
                return `Object<{ ${Object.entries(
                    this.data as TagDataMap[typeof this.tag],
                )
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(", ")} }>`;
            case Tag.UNION:
                return `Union<${(this.data as TagDataMap[typeof this.tag])
                    .map((item) => item)
                    .join(" | ")}>`;
            default:
                return `UNKNOWN<${JSON.stringify(this.data)}>`;
        }
    }

    validate(value: unknown): value is T {
        switch (this.tag) {
            case Tag.LITERAL:
                return value === this.data;
            case Tag.BIGINT:
                return typeof value === "bigint";
            case Tag.BOOLEAN:
                return typeof value === "boolean";
            case Tag.STRING:
                return typeof value === "string";
            case Tag.NUMBER:
                return typeof value === "number";
            case Tag.NULL:
                return value === null;
            case Tag.UNDEFINED:
                return typeof value === "undefined";
            case Tag.DATE:
                return value instanceof Date && !isNaN(value.getTime());
            case Tag.ARRAY:
                return (
                    Array.isArray(value) &&
                    value.every((item) =>
                        (this.data as TagDataMap[typeof this.tag]).validate(
                            item,
                        ),
                    )
                );
            case Tag.SET: {
                if (!(value instanceof Set)) return false;
                for (const item of value) {
                    if (
                        !(this.data as TagDataMap[typeof this.tag]).validate(
                            item,
                        )
                    )
                        return false;
                }
                return true;
            }
            case Tag.MAP: {
                if (!(value instanceof Map)) return false;
                const { key, value: valueSchema } = this
                    .data as TagDataMap[typeof this.tag];
                for (const [k, v] of value) {
                    if (!key.validate(k) || !valueSchema.validate(v)) {
                        return false;
                    }
                }
                return true;
            }
            case Tag.RECORD: {
                if (!value || typeof value !== "object") return false;
                const { key, value: valueSchema } = this
                    .data as TagDataMap[typeof this.tag];
                for (const [k, v] of entries(value)) {
                    if (!key.validate(k) || !valueSchema.validate(v)) {
                        return false;
                    }
                }
                return true;
            }
            case Tag.INSTANCEOF:
                return (
                    value instanceof (this.data as TagDataMap[typeof this.tag])
                );
            case Tag.OBJECT: {
                if (!value || typeof value !== "object") return false;
                for (const [key, prop] of entries(
                    this.data as TagDataMap[typeof this.tag],
                )) {
                    if (!prop.validate((value as Dict)[key])) {
                        return false;
                    }
                }
                return true;
            }
            case Tag.UNION:
                return (this.data as TagDataMap[typeof this.tag]).some((item) =>
                    item.validate(value),
                );
            default:
                return false;
        }
    }

    /**
     * Compares two Date objects for equality
     */
    static compareDate(d1: Date, d2: Date): boolean {
        return d1.getTime() === d2.getTime();
    }
}

export interface TagDataMap extends Record<Tag, unknown> {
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
