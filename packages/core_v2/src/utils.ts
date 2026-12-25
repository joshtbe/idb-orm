import { ErrorType, StoreError } from "./error";
import { Dict, UnWrapFunctions } from "./util-types";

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

export function uuid(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    throw new Error("crypto.randomUUID() is not defined");
}

export function getDate() {
    return new Date();
}

export function handleRequest<T>(
    req: IDBRequest<T>,
    onError?: () => StoreError<ErrorType>,
) {
    return new Promise<T>((res, rej) => {
        req.onsuccess = () => {
            res(req.result);
        };
        req.onerror = (event) => {
            rej(
                onError?.() ??
                    new StoreError(
                        "UNKNOWN",
                        (event.target as IDBOpenDBRequest).error?.message ??
                            "An unknown error occurred",
                    ),
            );
        };
    });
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
