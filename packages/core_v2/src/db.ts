import { defineStore, p, Store, StoreInstance } from "./store";
import { Transaction } from "./transaction";
import { entries, handleRequest } from "./utils";

export interface DatabaseDefinition {
    name: string;
    version: number;
    stores: Store[];
}

type ToStoreMapHelper<T> = T extends Record<string, Store> ? T : never;
type ToStoreMap<T extends readonly Store[]> = ToStoreMapHelper<{
    [K in T[number] as K["name"]]: K;
}>;

export class Database<const T extends DatabaseDefinition> {
    readonly name: T["name"];
    readonly version: T["version"];
    readonly stores: ToStoreMap<T["stores"]>;
    protected connection?: IDBDatabase;

    constructor(input: T) {
        this.name = input.name;
        this.version = input.version;
        this.stores = Object.fromEntries(
            input.stores.map((s) => [s.name, s]),
        ) as ToStoreMap<T["stores"]>;
        // TODO: Resolve and validate relations and primary keys
    }

    async connect() {
        const openRequest = window.indexedDB.open(this.name, this.version);
        const instances: Record<string, StoreInstance> = {};
        openRequest.onupgradeneeded = (event: any) => {
            const db: IDBDatabase = event.target.result;

            for (const [key, Store] of entries(this.stores)) {
                const instance = new Store(db);
                if (!db.objectStoreNames.contains(key)) {
                    db.createObjectStore(key, {
                        // We are using our implementation of autoIncrement instead
                        autoIncrement: false,
                        keyPath: instance.primaryKey,
                    });
                }
                instances[key] = instance;
            }
        };
        const db = await handleRequest(openRequest);
        this.connection = db;
        await this.loadStores(instances);
        return db;
    }

    protected async loadStores(stores: Record<string, StoreInstance>) {
        if (!this.connection) return;
        const storeNames = Object.keys(stores);
        const tx = new Transaction(this.connection, storeNames, "readonly");
        const promises: Promise<void>[] = [];
        for (const [name, store] of entries(stores)) {
            promises.push(store.load(tx.getStore(name)));
        }
        await Promise.all(promises);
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
        dasdas: p.number().primary(),
    },
});

const CommentStore = defineStore({
    name: "comment",
    fields: {
        id: p.string().primary(),
        name: p.string(),
        content: p.number().array().optional(),
        arr: p.bool().unique(),
        files: p.instanceOf("File").array(),
        subComments: () => p.oneToMany(CommentStore, "id"),
        parent: () => p.inverseOf(CommentStore, "subComments"),
        post: () => p.inverseOf(PostStore, "comments"),
        test: () => p.oneToMany(PostStore, "id"),
    },
});

const d = new Database({
    name: "char2",
    version: 1,
    stores: [PostStore, CommentStore, Test],
});
