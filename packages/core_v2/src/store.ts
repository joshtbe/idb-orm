import { Transaction } from "./transaction";
import { UnWrapFunctions } from "./util-types";
import {
    ReferencableFields,
    RelationFields,
    ValidField,
    Relation,
    invertRelationMode,
    ScalarField,
    PrimaryKey,
    generatorMap,
} from "./field";
import { getDate, unWrapFunctions } from "./utils";
import { IndexedDbStorable, StorableKey, Tag, Tagged, Type } from "./typing";
import { ObjectStore } from "./object-store";
import { LiteralUnion } from "type-fest";

interface StoreDefinition<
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
        const ctor = globalThis[key] as DateConstructor;
        return ScalarField.define(
            Type.instanceOf(ctor) as Tagged<
                InstanceType<typeof ctor> extends IndexedDbStorable
                    ? InstanceType<typeof ctor>
                    : never,
                Tag.INSTANCEOF,
                typeof ctor
            >,
        );
    },
    manyToOne<T extends Store, K extends ReferencableFields<T["fields"]>>(
        store: T,
        on: K,
    ) {
        return new Relation({
            to: store,
            mode: "manyToOne" as const,
            on: on as Extract<typeof on, string>,
        });
    },
    oneToMany<T extends Store, K extends ReferencableFields<T["fields"]>>(
        store: T,
        on: K,
    ) {
        return new Relation({
            to: store,
            mode: "oneToMany" as const,
            on: on as Extract<typeof on, string>,
        });
    },
    inverseOf<
        T extends Store,
        K extends RelationFields<T["fields"]> & keyof ValidField,
    >(store: T, from: K) {
        const otherMode = store.fields[from];
        if (typeof otherMode !== "function") {
            throw new Error("Non-relation cannot have an inverse.");
        }

        return new Relation({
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

export type WithTransaction<
    T extends object,
    M extends IDBTransactionMode = IDBTransactionMode,
> = {
    tx?: Transaction<M, string>;
} & T;

export abstract class StoreInstance<
    T extends StoreDefinition = StoreDefinition,
> {
    abstract readonly name: T["name"];
    abstract readonly primaryKey: FindPrimaryKey<T["fields"]>;
    protected abstract readonly fields: UnWrapFunctions<T["fields"]>;

    protected readonly autoIncrementData?: {
        loaded: boolean;
        value: number;
    };

    constructor(protected readonly db: IDBDatabase) {}

    async load(store: ObjectStore) {
        const pk = this.getPrimaryKey();
        if (
            !pk.hasDefault ||
            pk.tag.tag !== Tag.NUMBER ||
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
                return generatorMap[pk.tag.tag as Tag.NUMBER][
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
    new (db: IDBDatabase): StoreInstance<T>;
    readonly name: T["name"];
    readonly fields: T["fields"];
}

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

    const pk = "" as FindPrimaryKey<typeof fieldValues>;
    return class extends StoreInstance<{
        name: N;
        fields: typeof fieldValues;
    }> {
        static readonly name: N = def.name;
        static readonly fields = fieldValues;

        readonly primaryKey = pk;
        readonly name = def.name;
        protected readonly fields = unWrapFunctions(fieldValues);
    };
}

// TODO: fields that are the source of relations must have the "unique" property
