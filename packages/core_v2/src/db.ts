import { defineStore, p, Store, StoreDefinition, StoreInstance } from "./store";
import { Transaction } from "./utils/transaction";
import { Query, QueryOutput } from "./typing/query";
import { Dict, StringKeys } from "./typing/util-types";
import { entries, handleRequest } from "./utils";

export interface DatabaseDefinition {
    name: string;
    version: number;
    stores: Store[];
    config?: DatabaseConfiguration;
}

type ToStoreMap<T extends readonly Store[]> = Extract<
    {
        [K in T[number] as K["name"]]: InstanceType<K>;
    },
    Dict<StoreInstance<StoreDefinition>>
>;

export type DatabaseValidation = "onInsert" | "onRetrieve" | "both" | "never";
export type TransactionScope = "computed" | "lazy";

export interface DatabaseConfiguration {
    /**
     * How should data be validated when interacting with the database.
     * * `onInsert`: Data is only validated when inserting data.
     * * `onRetrieve`: Data is only validated when retrieving data.
     * * `both`: Data is validated on insertion AND retrieval.
     * * `never`: Data is never validated (type-only).
     *
     * @default "onInsert"
     */
    validationStrategy?: DatabaseValidation;
    /**
     * Specifies how transaction scopes should be created.
     * * `computed`: The query is analyzed and only touched stores are included in the transaction.
     * * `lazy`: All stores are included in the transaction.
     *
     * @default "computed"
     */
    transactionScope?: TransactionScope;
}

export class Database<const T extends DatabaseDefinition = DatabaseDefinition> {
    readonly name: T["name"];
    readonly version: T["version"];
    readonly stores: ToStoreMap<T["stores"]>;
    readonly storeNames: StringKeys<T["stores"]>[];
    readonly config: Required<DatabaseConfiguration>;
    protected connection?: IDBDatabase;

    constructor(input: T) {
        this.name = input.name;
        this.version = input.version;
        this.config = {
            validationStrategy: input.config?.validationStrategy ?? "onInsert",
            transactionScope: input.config?.transactionScope ?? "computed",
        };
        this.stores = Object.fromEntries(
            input.stores.map((Ctor) => [Ctor.name, new Ctor(this)]),
        ) as ToStoreMap<T["stores"]>;
        this.storeNames = Object.keys(input.stores) as StringKeys<
            T["stores"]
        >[];
        // TODO: Resolve and validate relations and primary keys
    }

    async connect() {
        if (this.connection) return this.connection;

        const openRequest = window.indexedDB.open(this.name, this.version);
        openRequest.onupgradeneeded = (event: any) => {
            const db: IDBDatabase = event.target.result;

            for (const [key, instance] of entries(this.stores)) {
                if (!db.objectStoreNames.contains(key)) {
                    db.createObjectStore(key, {
                        // We are using our implementation of autoIncrement instead
                        autoIncrement: false,
                        keyPath: instance.primaryKey,
                    });
                }
            }
        };
        const db = await handleRequest(openRequest);
        this.connection = db;
        await this.loadStores();
        return db;
    }

    protected async loadStores() {
        if (!this.connection) return;
        const storeNames = Object.keys(this.stores);
        const tx = new Transaction(this.connection, storeNames, "readonly");
        const promises: Promise<void>[] = [];
        for (const [name, store] of entries(this.stores)) {
            promises.push(store.load(tx.getStore(name)));
        }
        await Promise.all(promises);
    }

    getDb() {
        return this.connection ?? null;
    }
}

const PostStore = defineStore({
    name: "post",
    fields: {
        id: p.string().primary().default("UUIDv4"),
        name: p.string().default("No Name").unique(),
        createdAt: p.createdAt(),
        comments: () => p.oneToMany(CommentStore, "id"),
    },
});

const Test = defineStore({
    name: "test",
    fields: {
        id: p.number().array().primary(),
        i: () => p.oneToMany(CommentStore, "id"),
    },
});

const CommentStore = defineStore({
    name: "comment",
    fields: {
        id: p.string().primary(),
        name: p.string(),
        content: p.number().array().optional(),
        arr: p.bool().array(),
        files: p.instanceOf("File").array(),
        subComments: () => p.oneToMany(CommentStore, "id"),
        parent: () => p.inverseOf(CommentStore, "subComments"),
        post: () => p.inverseOf(PostStore, "comments"),
        test: () => p.oneToMaybe(PostStore, "id"),
        help: () => p.manyToOne(Test, "id"),
    },
});

const _d = new Database({
    name: "char2",
    version: 1,
    stores: [PostStore, CommentStore, Test],
    config: {
        validationStrategy: "both",
    },
});
