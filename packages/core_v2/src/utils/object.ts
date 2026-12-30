import { Dict, UnWrapFunctions } from "../typing/util-types";

export type ReadonlyDeepObject<O extends object> = {
    readonly [K in keyof O]: O[K] extends object
        ? O[K] extends Function
            ? O[K]
            : ReadonlyDeepObject<O[K]>
        : O[K];
};
export function deepObjectFreeze<T extends object>(
    obj: T,
): ReadonlyDeepObject<T> {
    for (const key in obj) {
        if (!Object.hasOwn(obj, key)) continue;

        const element = obj[key];
        if (typeof element === "object" && !Object.isFrozen(element)) {
            Object.freeze(element);
        }
    }
    return Object.freeze(obj);
}

export type KeysAsString<T> = `${Exclude<keyof T, symbol>}`;
export type NoSymbolKeys<T extends object> = T[Exclude<keyof T, symbol>];

export function* entries<T extends object>(
    obj: T,
): Generator<[KeysAsString<T>, NoSymbolKeys<T>]> {
    for (const key in obj) {
        if (!Object.hasOwn(obj, key)) continue;
        yield [key as KeysAsString<T>, obj[key] as unknown as NoSymbolKeys<T>];
    }
}

export function unWrapFunctions<T extends object>(dict: T) {
    const called: Dict = {};
    for (const [key, value] of entries(dict)) {
        if (typeof value === "function") {
            called[key] = (value as () => unknown)();
        } else {
            called[key] = value;
        }
    }
    return called as UnWrapFunctions<T>;
}
