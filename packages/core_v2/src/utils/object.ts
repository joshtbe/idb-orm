import type { Store } from "../store";
import { WhereClause } from "../typing";
import { Dict, UnWrapFunctions } from "../typing/util-types";
import { IDBDict, IndexedDbStorable } from "../validator";
import { deepEqual } from "./equal";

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

export function constructWhereFilter(
    filter?: WhereClause<Store<any>>,
): (value: IDBDict) => boolean {
    if (!filter) return () => true;
    else if (typeof filter === "function") return filter;

    const checks: Array<
        | [
              key: string,
              IsFun: true,
              filter: (value: IndexedDbStorable) => boolean,
          ]
        | [key: string, IsFun: false, filter: IndexedDbStorable]
    > = [];
    for (const [key, value] of entries(filter)) {
        if (typeof value === "function") {
            checks.push([
                key,
                true,
                value as (value: IndexedDbStorable) => boolean,
            ]);
        } else {
            checks.push([key, false, value]);
        }
    }
    return (value: IDBDict) =>
        checks.every((e) =>
            e[1] ? e[2](value[e[0]]) : deepEqual(e[2], value[e[0]]),
        );
}

export function constructSelectFilter(
    filter?: Dict<boolean | undefined>,
): (value: IDBDict) => IDBDict {
    if (filter) {
        const pickedKeys: string[] = [];
        const omitKeys: string[] = [];
        for (const [key, value] of entries(filter)) {
            if (value) {
                pickedKeys.push(key);
            } else {
                omitKeys.push(key);
            }
        }
        if (pickedKeys.length > 0) {
            // Omitted keys don't matter
            return (value) => {
                const copy: IDBDict = {};
                for (const key of pickedKeys) {
                    copy[key] = value[key];
                }
                return copy;
            };
        } else if (omitKeys.length > 0) {
            // There are some keys that need to be omitted
            return (value) => {
                const copy: IDBDict = { ...value };
                for (const key of omitKeys) {
                    delete copy[key];
                }
                return copy;
            };
        }
    }

    // Otherwise, return identity
    return (value) => value;
}
