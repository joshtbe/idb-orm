import { Transaction } from "./utils/transaction";
import {
    PartialOnUndefined,
    RemoveNeverValues,
    Simplify,
    UnWrapFunctions,
} from "./typing/util-types";
import {
    ReferencableFields,
    ValidField,
    Relation,
    invertRelationMode,
    ScalarField,
    PrimaryKey,
    generatorMap,
    RelationFields,
    FieldType,
    AnyRelation,
    RelationColumnType,
} from "./field";
import {
    constructSelectFilter,
    constructWhereFilter,
    entries,
    getDate,
    unWrapFunctions,
} from "./utils";
import {
    IDBDict,
    IDBSchema,
    IndexedDbStorable,
    StorableKey,
    Tag,
    Type,
} from "./validator";
import { ObjectStore } from "./utils/object-store";
import { LiteralUnion } from "type-fest";
import { StoreError } from "./utils/error";
import { Database } from "./db";
import { AnyQuery, Dict } from "./typing";
import { Validated } from "./field/validated";

export interface StoreDefinition<
    N extends string = string,
    F extends ValidField = ValidField,
> {
    name: N;
    fields: F;
}

export const p = {
    string() {
        return ScalarField.define(Type.string());
    },
    bool() {
        return ScalarField.define(Type.boolean());
    },
    number() {
        return ScalarField.define(Type.number());
    },
    createdAt() {
        return ScalarField.define(Type.date()).readonly().default(getDate);
    },
    instanceOf<T extends StorableKey>(key: T) {
        return ScalarField.define(Type.instanceOf(globalThis[key]));
    },
    manyToOne<T extends Store, K extends ReferencableFields<T["fields"]>>(
        store: T,
        on: K,
    ) {
        return Relation.define({
            to: store,
            mode: "manyToOne",
            on,
        });
    },
    oneToMany<T extends Store, K extends ReferencableFields<T["fields"]>>(
        store: T,
        on: K,
    ) {
        return Relation.define({
            to: store,
            mode: "oneToMany",
            on,
        });
    },
    oneToMaybe<T extends Store, K extends ReferencableFields<T["fields"]>>(
        store: T,
        on: K,
    ) {
        return Relation.define({
            to: store,
            mode: "oneToMaybe",
            on,
        });
    },
    inverseOf<T extends Store, K extends RelationFields<T["fields"]>>(
        store: T,
        from: K,
    ) {
        const otherMode = store.fields[from];
        if (typeof otherMode !== "function") {
            throw new Error("Non-relation cannot have an inverse.");
        }

        return Relation.define({
            to: store,
            mode: invertRelationMode(
                otherMode().mode as T["fields"][K] extends () => Relation<
                    infer I
                >
                    ? I["mode"]
                    : never,
            ),
            on: from,
        });
    },
};

export type WithTx<
    T extends object,
    M extends IDBTransactionMode = IDBTransactionMode,
> = {
    tx?: Transaction<M, string>;
} & T;

export abstract class StoreInstance<
    T extends StoreDefinition = StoreDefinition,
> extends Validated<StoreDefColumns<T>> {
    abstract readonly name: T["name"];
    abstract readonly primaryKey: FindPrimaryKey<T["fields"]>;
    protected abstract readonly fields: UnWrapFunctions<T["fields"]>;
    

    protected readonly autoIncrementData?: {
        loaded: boolean;
        value: number;
    };

    constructor(protected readonly db: Database<any>) {
        const obj = {};
        super(Type.object(obj) as unknown as IDBSchema<StoreDefColumns<T>>);
        this.populateSchema(obj);
    }

    private populateSchema(obj: Dict<IDBSchema>) {
        for (const [key, item] of this.fieldItems()) {
            obj[key] = item.schema;
        }
    }

    async findFirst(
        query: Omit<AnyQuery, "limit">,
    ): Promise<IDBDict | undefined> {
        return (await this.query({ ...query, limit: 1 }))[0];
    }

    findMany(query: AnyQuery): Promise<IDBDict[]> {
        return this.query(query);
    }

    protected async query({
        tx,
        where,
        select,
        include,
        limit = Number.POSITIVE_INFINITY,
        skip = 0,
    }: WithTx<AnyQuery>): Promise<IDBDict[]> {
        const db = await this.db.connect();
        tx ??= new Transaction(db, this.getTouchedStores(include), "readonly");
        const store = tx.getStore(this.name);
        const whereFilter = constructWhereFilter(where);
        const selectFilter = constructSelectFilter(select);
        let index = 0;
        const items: IDBDict[] = [];
        await store.openCursor((cur) => {
            if (whereFilter(cur.value)) {
                index++;
                if (index > skip) {
                    const selected = selectFilter(cur.value);
                    items.push(selected);
                    if (items.length >= limit) return false;
                }
            }
            cur.continue();
            return true;
        });
        return items;
    }

    /**
     * Gets an array of all the stores touched by a query.
     * @param include Include clause to parse.
     * @returns List of strings corresponding to touched store names.
     */
    protected getTouchedStores(include?: AnyQuery["include"]): string[] {
        if (this.db.config.transactionScope === "lazy")
            return this.db.storeNames;

        const touched: string[] = [this.name];
        if (!include) return touched;
        for (const [key, value] of entries(include)) {
            if (value) {
                const other = this.fields[key];
                if (!other || !(other instanceof Relation)) {
                    continue;
                }
                if (typeof value === "object") {
                    touched.push(
                        ...(
                            this.db.stores[other.to.name] as StoreInstance<any>
                        ).getTouchedStores(value["include"]),
                    );
                } else {
                    touched.push(other.to.name as string);
                }
            }
        }
        return touched;
    }

    *fieldItems() {
        for (const [key, value] of entries(this.fields)) {
            yield [
                key,
                value as PrimaryKey | ScalarField<IndexedDbStorable> | Relation,
            ] as const;
        }
    }

    async load(store: ObjectStore) {
        const pk = this.getPrimaryKey();
        if (
            !pk.hasDefault ||
            pk.schema.tag !== Tag.NUMBER ||
            !this.autoIncrementData?.loaded
        ) {
            return;
        }

        let maxValue = 0;
        await store.openCursor(
            (cursor) => {
                if (typeof cursor.primaryKey === "number") {
                    if (cursor.primaryKey > maxValue) {
                        maxValue = cursor.primaryKey;
                        return false;
                    }
                }
                cursor.continue();
                return true;
            },
            { direction: "prev" },
        );
        this.autoIncrementData.loaded = true;
        this.autoIncrementData.value = maxValue;
    }

    getPrimaryKey() {
        return this.fields[this.primaryKey] as GetPrimaryKey<T>;
    }

    generate() {
        const pk = this.getPrimaryKey();
        if (!pk.hasDefault || !pk.generator) {
            throw new Error("No Primary Key generator defined.");
        }

        type Out = PrimaryKeyType<T>;

        if (typeof pk.generator === "string") {
            if (pk.generator === "autoIncrement") {
                if (!this.autoIncrementData?.loaded) {
                    throw new Error("autoIncrement data not loaded.");
                }
                return ++this.autoIncrementData.value as Out;
            } else {
                return generatorMap[pk.schema.tag as Tag.NUMBER][
                    pk.generator as "now"
                ]() as Out;
            }
        } else {
            return pk.generator() as Out;
        }
    }
}

type FindPrimaryKey<T extends ValidField> = LiteralUnion<
    keyof {
        [K in keyof T as T[K] extends PrimaryKey ? K : never]: true;
    },
    string
>;

type GetPrimaryKey<T extends StoreDefinition> =
    T["fields"][FindPrimaryKey<T["fields"]>] extends PrimaryKey<infer P>
        ? PrimaryKey<P>
        : never;

type PrimaryKeyType<T extends StoreDefinition> =
    T["fields"][FindPrimaryKey<T["fields"]>] extends PrimaryKey<infer P>
        ? P["type"]
        : never;

export interface Store<T extends StoreDefinition = StoreDefinition> {
    new (db: Database<any>): StoreInstance<T>;
    readonly name: T["name"];
    readonly fields: T["fields"];
}

export type ScalarStoreColumns<T extends Store<any>> = Simplify<
    PartialOnUndefined<
        RemoveNeverValues<{
            -readonly [K in keyof T["fields"]]: T["fields"][K] extends AnyRelation
                ? never
                : FieldType<T["fields"][K]>;
        }>
    >
>;

export type StoreColumns<T extends StoreDefinition> = Simplify<
    PartialOnUndefined<
        RemoveNeverValues<{
            -readonly [K in keyof T["fields"]]: T["fields"][K] extends AnyRelation<
                infer D
            >
                ? RelationColumnType<D>
                : T["fields"][K] extends Validated<infer E>
                  ? E
                  : never;
        }>
    >
>;

export type StoreDefColumns<T extends StoreDefinition> = Simplify<
    PartialOnUndefined<
        RemoveNeverValues<{
            -readonly [K in keyof T["fields"]]: T["fields"][K] extends Validated<
                infer E
            >
                ? E
                : never;
        }>
    >
>;

export function defineStore<N extends string, const F extends object>(def: {
    name: N;
    fields: F;
}): Store<{
    name: N;
    fields: F extends StoreDefinition["fields"] ? F : never;
}> {
    const fieldValues = def.fields as F extends StoreDefinition["fields"]
        ? F
        : never;

    const pk: FindPrimaryKey<typeof fieldValues> | undefined = Object.entries(
        fieldValues,
    ).find(([_, f]) => f instanceof PrimaryKey)?.[0];
    if (!pk) {
        throw new StoreError(
            "INVALID_CONFIG",
            `Store '${def.name}' does not have a Primary Key.`,
        );
    }
    return class extends StoreInstance<{
        name: N;
        fields: typeof fieldValues;
    }> {
        static readonly name: N = def.name;
        static readonly fields = fieldValues;

        readonly primaryKey = pk!;
        readonly name = def.name;
        protected readonly fields = unWrapFunctions(fieldValues);
    };
}
