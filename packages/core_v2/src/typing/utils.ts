import { Dict, Primitive } from "../util-types";
import { entries } from "../utils";
import { Tag, TypeTag, ValidType } from "./types";

/**
 * Compares two Date objects for equality
 */
export function compareDate(d1: Date, d2: Date): boolean {
  return d1.getTime() === d2.getTime();
}

export function isPrimitive(def: TypeTag): def is TypeTag<Primitive> {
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

export function typeToString(tagDef: TypeTag): string {
  const def = tagDef as ValidType;
  switch (def.tag) {
    case Tag.LITERAL:
      return String(def.value);
    case Tag.ANY:
      return "any";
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
    case Tag.OPTIONAL:
      return `Optional<${typeToString(def.of)}>`;
    case Tag.REQUIRED:
      return `Required<${typeToString(def.of)}>`;
    case Tag.ARRAY:
      return `Array<${typeToString(def.of)}>`;
    case Tag.SET:
      return `Set<${typeToString(def.of)}>`;
    case Tag.MAP:
      return `Map<${typeToString(def.key)}, ${typeToString(def.value)}>`;
    case Tag.RECORD:
      return `Record<${typeToString(def.key)}, ${typeToString(def.value)}>`;
    case Tag.INSTANCEOF:
      return `InstanceOf<${def.ctor.name}>`;
    case Tag.OBJECT:
      return `Object<{ ${Object.entries(def.props)
        .map(([k, v]) => `${k}: ${typeToString(v)}`)
        .join(", ")} }>`;
    case Tag.UNION:
      return `Union<${def.options
        .map((item) => typeToString(item))
        .join(" | ")}>`;
    default:
      return `UNKNOWN<${JSON.stringify(def)}>`;
  }
}

export function validateType<T extends TypeTag>(
  tagDef: T,
  value: unknown,
): value is T["~type"] {
  const def = tagDef as ValidType;
  switch (def.tag) {
    case Tag.LITERAL:
      return value === def.value;
    case Tag.ANY:
      return true;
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
    case Tag.OPTIONAL:
      return typeof value === "undefined" || validateType(def.of, value);
    case Tag.REQUIRED:
      return typeof value !== "undefined" && validateType(def.of, value);
    case Tag.ARRAY:
      return (
        Array.isArray(value) &&
        value.every((item) => validateType(def.of, item))
      );
    case Tag.SET: {
      if (!(value instanceof Set)) return false;
      for (const item of value) {
        if (!validateType(def.of, item)) return false;
      }
      return true;
    }
    case Tag.MAP: {
      if (!(value instanceof Map)) return false;
      for (const [k, v] of value) {
        if (!validateType(def.key, k) || !validateType(def.value, v)) {
          return false;
        }
      }
      return true;
    }
    case Tag.RECORD: {
      if (!value || typeof value !== "object") return false;
      for (const [k, v] of entries(value)) {
        if (!validateType(def.key, k) || !validateType(def.value, v)) {
          return false;
        }
      }
      return true;
    }
    case Tag.INSTANCEOF:
      return value instanceof def.ctor;
    case Tag.OBJECT: {
      if (!value || typeof value !== "object") return false;
      for (const [key, prop] of entries(def.props)) {
        if (!validateType(prop, (value as Dict)[key])) {
          return false;
        }
      }
      return true;
    }
    case Tag.UNION:
      return def.options.some((item) => validateType(item, value));
    default:
      return false;
  }
}
