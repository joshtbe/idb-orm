import { ErrorType, StoreError } from "./error";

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
