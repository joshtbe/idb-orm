import { FieldType, OnlyValidPrimaryKeys, PrimaryKey, ScalarField } from ".";
import { Store, StoreDefinition } from "../store";
import {
    IDBSchema,
    IndexedDbStorable,
    Type,
    ValidPrimaryKey,
} from "../validator";
import { If, StringKeys } from "../typing/util-types";
import { Validated } from "./validated";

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

/**
 * Wrapper around the {@link Array} type that only serves to clearly denote an array of reference values.
 *
 * Because references can themselves be arrays (and nested at that), this type is
 * used to denote if a field is an array of references or a reference that is an array.
 *
 * Structurally it is no different from `Array<T>`.
 *
 * @example
 * ReferenceArray<string> // A string array where each element is a reference value.
 */
export interface ReferenceArray<T> extends Array<T> {}

type RelationArrayHelper<T, AsRef extends boolean> = If<
    AsRef,
    ReferenceArray<T>,
    T[]
>;

export interface RelationColumnTypeMap<
    T,
    UseRef extends boolean = true,
> extends Record<RelationMode, unknown> {
    oneToMany: RelationArrayHelper<T, UseRef>;
    manyToMany: RelationArrayHelper<T, UseRef>;
    manyToOne: T;
    oneToOne: T;
    maybeToOne: T;
    oneToMaybe: T | null;
}
/**
 * Extracts the literal type stored in the column in the database
 */
export type RelationColumnType<
    T extends RelationDefinition,
    UseRef extends boolean = true,
> = RelationColumnTypeMap<T["to"]["~type"], UseRef>[T["mode"]];

export class Relation<
    T extends RelationDefinition = RelationDefinition,
> extends Validated<RelationColumnType<T>> {
    readonly to: Store<StoreDefinition & T["to"]>;
    readonly mode: T["mode"];
    readonly on: T["to"]["on"];

    private constructor(def: RelationInput<T>) {
        const schema = (
            def.to.fields[def.on] as
                | ScalarField<IndexedDbStorable, any>
                | PrimaryKey
        ).schema;
        super(
            (def.mode === "manyToMany" || def.mode === "oneToMany"
                ? Type.array(schema)
                : def.mode === "oneToMaybe"
                  ? Type.nullable(schema)
                  : schema) as IDBSchema<RelationColumnType<T>>,
        );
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
