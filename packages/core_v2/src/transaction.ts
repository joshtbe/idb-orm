import {
    InvalidTransactionError,
    ObjectStoreNotFoundError,
    StoreError,
    UnknownError,
} from "./error";
import { ObjectStore } from "./object-store";
import { Arrayable, Dict, Promisable } from "./util-types";

export type TransactionStatus = "running" | "aborted" | "complete" | "error";
export type TransactionEventHandler = (
    tx: Transaction<IDBTransactionMode>,
    ev: Event,
) => void;
export interface TransactionOptions extends Partial<{
    onAbort: TransactionEventHandler;
    onError: TransactionEventHandler;
    onComplete: TransactionEventHandler;
}> {}

export class Transaction<
    Mode extends IDBTransactionMode,
    Stores extends string = string,
> {
    private internal: IDBTransaction;
    public status: TransactionStatus;
    public error: StoreError | null = null;
    private inWrap = false;

    /**
     * A record of store names to `IDBObjectStore` objects
     */
    private readonly objectStores: Map<Stores, ObjectStore>;

    constructor(transaction: Transaction<Mode, Stores>);

    constructor(
        first: IDBDatabase,
        stores: Arrayable<Stores>,
        mode: Mode,
        options?: TransactionOptions,
    );

    constructor(
        first: IDBDatabase | Transaction<Mode, Stores>,
        stores?: Arrayable<Stores>,
        mode?: Mode,
        options: TransactionOptions = {},
    ) {
        if (first instanceof Transaction) {
            this.internal = first.internal;
            this.status = first.status;
            this.error = first.error;
            this.objectStores = first.objectStores;
            this.inWrap = first.inWrap;
        } else {
            if (!stores || (Array.isArray(stores) && stores.length === 0)) {
                throw new InvalidTransactionError(
                    `Transaction must be bound to at least 1 store.`,
                );
            }
            this.internal = first.transaction(stores, mode);
            this.status = "running";
            this.objectStores = new Map();
            Array.from(this.internal.objectStoreNames).forEach((s) => {
                this.objectStores.set(s as Stores, this.getObjectstore(s));
            });
            this.internal.onabort = this.registerHandler(
                "aborted",
                options.onAbort,
            );
            this.internal.onerror = this.registerHandler(
                "error",
                options.onError,
            );
            this.internal.oncomplete = this.registerHandler(
                "complete",
                options.onComplete,
            );
        }
    }

    abort(error: StoreError) {
        // Multiple aborts do nothing
        if (this.status !== "aborted") {
            this.internal.abort();
        }
        this.status = "aborted";
        this.error = error;
        return this.error;
    }

    commit() {
        this.internal.commit();
    }

    /**
     * Gets the internal `IDBTransaction` object
     *
     * It's recommended you don't use this function and use the built-in functions of the wrapper
     * @returns Internal transaction object
     */
    getInternal() {
        return this.internal;
    }

    getStore<T = Dict>(store: Stores): ObjectStore<T> {
        const s = this.objectStores.get(store);
        if (!s)
            throw this.abort(
                new InvalidTransactionError(
                    `Store '${store}' is not a part of this transaction`,
                ),
            );
        return s as ObjectStore<T>;
    }

    get mode() {
        return this.internal.mode as Mode;
    }

    is(status: TransactionStatus) {
        return this.status === status;
    }

    contains(stores: Arrayable<string>) {
        if (!Array.isArray(stores)) {
            stores = [stores];
        }
        for (const store of stores) {
            if (!this.objectStores.has(store as Stores)) {
                return false;
            }
        }
        return true;
    }

    private getObjectstore(store: string) {
        try {
            return new ObjectStore(this, this.internal.objectStore(store));
        } catch {
            throw this.abort(
                new ObjectStoreNotFoundError(
                    `No ObjectStore with the name '${store}' found`,
                ),
            );
        }
    }

    private registerHandler(
        status: TransactionStatus,
        fn: TransactionEventHandler = () => {},
    ) {
        return (e: Event) => {
            this.status = status;
            fn(this, e);
        };
    }

    async wrap<Output>(
        fn: (tx: Omit<this, "wrap">) => Promisable<Output>,
    ): Promise<Output> {
        // Use inWrap to avoid layering many try-catch blocks
        if (this.inWrap) {
            return await fn(this);
        }

        this.inWrap = true;
        try {
            const result = await fn(this);
            this.inWrap = false;
            return result;
        } catch (error) {
            this.inWrap = false;
            if (error instanceof StoreError) {
                throw this.abort(error);
            } else {
                throw this.abort(new UnknownError(JSON.stringify(error)));
            }
        }
    }
}
