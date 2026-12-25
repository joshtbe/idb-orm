import { Dict, Primitive } from "../util-types";
import { entries } from "../utils";
import { IndexedDbStorable } from "./storeable";
import { AllValidTags, Tag, Tagged } from "./types";

/**
 * Compares two Date objects for equality
 */
export function compareDate(d1: Date, d2: Date): boolean {
    return d1.getTime() === d2.getTime();
}

export function isPrimitive(
    def: AllValidTags,
): def is Tagged<Primitive, any, never> {
    switch (def.tag) {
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

export function typeToString(def: AllValidTags): string {
    switch (def.tag) {
        case Tag.LITERAL:
            return String(def.data.value);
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
            return `Array<${typeToString(def.data)}>`;
        case Tag.SET:
            return `Set<${typeToString(def.data)}>`;
        case Tag.MAP:
            return `Map<${typeToString(def.data.key)}, ${typeToString(def.data.value)}>`;
        case Tag.RECORD:
            return `Record<${typeToString(def.data.key)}, ${typeToString(def.data.value)}>`;
        case Tag.INSTANCEOF:
            return `InstanceOf<${def.data.name}>`;
        case Tag.OBJECT:
            return `Object<{ ${Object.entries(def.data)
                .map(([k, v]) => `${k}: ${typeToString(v)}`)
                .join(", ")} }>`;
        case Tag.UNION:
            return `Union<${def.data
                .map((item) => typeToString(item))
                .join(" | ")}>`;
        default:
            return `UNKNOWN<${JSON.stringify(def)}>`;
    }
}

export function validateType<T extends IndexedDbStorable>(
    tagDef: Tagged<T, any, any>,
    value: unknown,
): value is T {
    const def = tagDef as AllValidTags;
    switch (def.tag) {
        case Tag.LITERAL:
            return value === def.data.value;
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
                value.every((item) => validateType(def.data, item))
            );
        case Tag.SET: {
            if (!(value instanceof Set)) return false;
            for (const item of value) {
                if (!validateType(def.data, item)) return false;
            }
            return true;
        }
        case Tag.MAP: {
            if (!(value instanceof Map)) return false;
            for (const [k, v] of value) {
                if (
                    !validateType(def.data.key, k) ||
                    !validateType(def.data.value, v)
                ) {
                    return false;
                }
            }
            return true;
        }
        case Tag.RECORD: {
            if (!value || typeof value !== "object") return false;
            for (const [k, v] of entries(value)) {
                if (
                    !validateType(def.data.key, k) ||
                    !validateType(def.data.value, v)
                ) {
                    return false;
                }
            }
            return true;
        }
        case Tag.INSTANCEOF:
            return value instanceof def.data;
        case Tag.OBJECT: {
            if (!value || typeof value !== "object") return false;
            for (const [key, prop] of entries(def.data)) {
                if (!validateType(prop, (value as Dict)[key])) {
                    return false;
                }
            }
            return true;
        }
        case Tag.UNION:
            return def.data.some((item) => validateType(item, value));
        default:
            return false;
    }
}
