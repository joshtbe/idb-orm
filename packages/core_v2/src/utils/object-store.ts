import { ErrorType, StoreError } from "./error";
import { Transaction } from "./transaction";
import { IDBCursorWithType, Promisable } from "../typing/util-types";
import { handleRequest } from ".";
import { IDBDict } from "../validator";

type ValidKey = IDBValidKey;

/**
 * A paper thin wrapper around IDBObjectStore
 */
export class ObjectStore<T = IDBDict> {
    constructor(
        private readonly tx: Transaction<IDBTransactionMode, string>,
        public readonly internal: IDBObjectStore,
    ) {}

    add(item: T) {
        return handleRequest(this.internal.add(item), () =>
            this.tx.abort(
                new StoreError("ADD_FAILED", "Item could not be added"),
            ),
        );
    }

    /**
     * Attempts to retrieve the value from the object store.
     *
     * Returns `undefined` if no value was found
     */
    get(key: ValidKey): Promise<T | undefined> {
        return handleRequest(this.internal.get(key), () =>
            this.tx.abort(
                new StoreError("GET_FAILED", "Item could not be retrieved"),
            ),
        );
    }

    /**
     * Like .get(), but throws an error if the item could not be found
     */
    async assertGet(key: ValidKey): Promise<T> {
        const item = (await handleRequest(this.internal.get(key), () =>
            this.tx.abort(
                new StoreError("GET_FAILED", "Item could not be retrieved"),
            ),
        )) as T | undefined;
        if (!item)
            throw this.tx.abort(
                new StoreError("NOT_FOUND", "Document Not Found"),
            );
        return item;
    }

    put(item: T) {
        return handleRequest(this.internal.put(item), () =>
            this.tx.abort(
                new StoreError("UPDATE_FAILED", "Item could not be updated"),
            ),
        );
    }

    delete(key: ValidKey): Promise<undefined> {
        return handleRequest(this.internal.delete(key), () =>
            this.tx.abort(
                new StoreError("DELETE_FAILED", "Item could not be deleted"),
            ),
        );
    }

    /**
     * Wrapper for the IDB Cursor functionality
     *
     * Return `true` from the function to contnue iteratering
     * Return `false` from the function to stop iteration early
     *
     * `cursor.continue()` must also be called to properly iterate
     */
    async openCursor(
        callback: (
            cursor: IDBCursorWithType<T>,
            tx: Transaction<IDBTransactionMode, string>,
        ) => Promisable<boolean>,
        options: {
            query?: IDBValidKey | IDBKeyRange;
            direction?: IDBCursorDirection;
            onError?: () => StoreError<ErrorType>;
        } = {},
    ) {
        const onError =
            options.onError ??
            (() => new StoreError("OPEN_CURSOR", "Cursor could not be opened"));
        const request = this.internal.openCursor(
            options.query,
            options.direction,
        );
        await new Promise<void>((res, reject) => {
            request.onsuccess = async (event) => {
                try {
                    if (!event.target) {
                        reject(this.tx.abort(onError()));
                    }
                    const cursor = (
                        event.target as IDBRequest<IDBCursorWithValue>
                    ).result;
                    if (!cursor || !(await callback(cursor, this.tx))) {
                        res();
                    }
                } catch (error) {
                    reject(
                        this.tx.abort(
                            error instanceof StoreError
                                ? error
                                : new StoreError(
                                      "UNKNOWN",
                                      JSON.stringify(error),
                                  ),
                        ),
                    );
                }
            };
            request.onerror = () => {
                reject(this.tx.abort(onError()));
            };
        });
    }
}
