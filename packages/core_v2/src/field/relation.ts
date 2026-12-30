import { FieldType, OnlyValidPrimaryKeys } from ".";
import { Store, StoreDefinition } from "../store";
import { ValidPrimaryKey } from "../validator";
import { StringKeys } from "../typing/util-types";

/**
 * A union of the different relation types
 */
export type RelationMode =
    | "manyToMany"
    | "manyToOne"
    | "oneToMany"
    | "oneToOne"
    | "oneToMaybe"
    | "maybeToOne";

/**
 * A mapping of relation types to its inverse
 */
export interface InvertRelationMap extends Record<RelationMode, RelationMode> {
    manyToMany: "manyToMany";
    oneToOne: "oneToOne";
    manyToOne: "oneToMany";
    oneToMany: "manyToOne";
    oneToMaybe: "maybeToOne";
}
export function invertRelationMode<T extends RelationMode>(
    mode: T,
): InvertRelationMap[T] {
    let result: string = mode;
    switch (mode) {
        case "oneToMany":
            result = "manyToOne";
            break;
        case "manyToOne":
            result = "oneToMany";
            break;
        case "oneToMaybe":
            result = "maybeToOne";
            break;
        case "maybeToOne":
            result = "oneToMaybe";
            break;
        default:
            break;
    }
    return result as InvertRelationMap[T];
}

/**
 * A wrapper type for abstracting relationships between stores
 */
export interface StoreRef<
    T extends string = string,
    TCol extends string = string,
    TType extends ValidPrimaryKey = ValidPrimaryKey,
> {
    /**
     * Name of the store
     */
    name: T;
    /**
     * Column of the other store the relation resides on
     */
    on: TCol;
    /**
     * The type of the corresponding column
     */
    "~type": TType;
}

export interface RelationDefinition {
    to: StoreRef;
    mode: RelationMode;
}

interface RelationInput<T extends RelationDefinition> {
    to: Store<StoreDefinition & T["to"]>;
    mode: T["mode"];
    on: T["to"]["on"];
}

export type AnyRelation<T extends RelationDefinition = any> =
    | Relation<T>
    | (() => Relation<T>);

export interface RelationColumnTypeMap<T> extends Record<
    RelationMode,
    unknown
> {
    oneToMany: T[];
    manyToMany: T[];
    manyToOne: T;
    oneToOne: T;
    maybeToOne: T;
    oneToMaybe: T | null;
}

/**
 * Extracts the literal type stored in the column in the database
 */
export type RelationColumnType<T extends RelationDefinition> =
    RelationColumnTypeMap<T["to"]["~type"]>[T["mode"]];

export class Relation<T extends RelationDefinition = RelationDefinition> {
    readonly to: Store<StoreDefinition & T["to"]>;
    readonly mode: T["mode"];
    readonly on: T["to"]["on"];

    private constructor(def: RelationInput<T>) {
        this.to = def.to;
        this.mode = def.mode;
        this.on = def.on;
    }

    static define<
        T extends Store,
        M extends RelationMode,
        On extends StringKeys<T["fields"]>,
    >(input: { to: T; mode: M; on: On }) {
        return new Relation<{
            to: StoreRef<
                T["name"],
                On,
                OnlyValidPrimaryKeys<FieldType<T["fields"][On]>>
            >;
            mode: M;
        }>(input);
    }
}
