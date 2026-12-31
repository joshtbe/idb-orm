import { Dict } from "../typing/util-types";

function isPlainObject(o: object): o is Dict {
    return o.constructor === Object;
}

function objectEqual(v1: object, v2: object): boolean {
    // If the two objects have a different constructor
    if (v1.constructor !== v2.constructor) return false;

    if (isPlainObject(v1)) {
        // It's a plain object
        const v1Keys = Object.keys(v1);
        const v2Keys = Object.keys(v2);
        if (v1Keys.length !== v2Keys.length) return false;
        for (const key of v1Keys) {
            if (!deepEqual(v1[key], (v2 as Dict)[key])) {
                return false;
            }
        }
        return true;
    }
    if (v1 instanceof Date) {
        return v1.getTime() === (v2 as typeof v1).getTime();
    } else if (v1 instanceof Set) {
        return (
            v1.size === (v2 as typeof v1).size &&
            v1.difference(v2 as typeof v1).size === 0
        );
    } else if (v1 instanceof Map) {
        const map2 = v2 as typeof v1;
        return (
            v1.size === map2.size &&
            Array.from(v1.entries()).every(([key, value]) =>
                deepEqual(value, map2.get(key)),
            )
        );
    } else if (v1 instanceof RegExp) {
        const r2 = v2 as typeof v1;
        return (
            v1.source === r2.source &&
            v1.flags.split("").sort().join("") ===
                r2.flags.split("").sort().join("")
        );
    }
    // TODO: Custom equal on a per-object class basis
    const v1Keys = Object.keys(v1);
    const v2Keys = Object.keys(v2);
    if (v1Keys.length !== v2Keys.length) return false;
    for (const key of v1Keys) {
        if (!deepEqual((v1 as Dict)[key], (v2 as Dict)[key])) {
            return false;
        }
    }
    return true;
}

/**
 * Function to check for equality between two values.
 *
 * This will check for deep equality on objects with nested fields.
 * @param v1 First value
 * @param v2 Second value
 * @returns Boolean indicating if the two values are equal or not.
 */
export function deepEqual(v1: unknown, v2: unknown): boolean {
    // Checks for all primitive values
    if (Object.is(v1, v2)) return true;
    if (typeof v1 === "object" && typeof v2 === "object") {
        if (!v1 && !v2) return true;
        else if ((!v1 && v2) || (v1 && !v2)) return false;
        const isV1Array = Array.isArray(v1);
        const isV2Array = Array.isArray(v2);
        if ((!isV1Array && isV2Array) || (isV1Array && !isV2Array)) {
            return false;
        } else if (isV1Array && isV2Array) {
            return (
                v1.length === v2.length &&
                v1.every((e, idx) => deepEqual(e, v2[idx]))
            );
        }
        return objectEqual(v1!, v2!);
    }
    return false;
}

/**
 * Function to determine if a given array contains a value.
 *
 * Each element of the array is checked with deep equality (not referential).
 * @param arr Array to search through.
 * @param item Item to search for.
 * @returns Boolean indicating if the item (or something structurally identical) is in the array or not.
 */
export function contains<T>(arr: T[], item: T): boolean {
    return arr.some((e) => deepEqual(e, item));
}
