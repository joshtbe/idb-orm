import { Database } from "../db";
import { Store, StoreColumns } from "../store";

import {
    AnyRelation,
    FieldType,
    PrimaryKey,
    PrimitiveFields,
    RelationColumnType,
    RelationColumnTypeMap,
    RelationFields,
    ScalarField,
} from "../field";
import { If, IsNever, IsUndefined, Simplify } from "./util-types";

export type WhereClauseFilter<T> = T | ((input: T) => boolean);

export type WhereClause<TStore extends Store<any>> = {
    [K in keyof TStore["fields"]]?: TStore["fields"][K] extends
        | PrimaryKey
        | ScalarField
        ? WhereClauseFilter<FieldType<TStore["fields"][K]>>
        : TStore["fields"][K] extends AnyRelation<infer D>
          ? WhereClauseFilter<RelationColumnType<D>>
          : never;
};

export type SelectClause<TStore extends Store<any>> = {
    [K in keyof TStore["fields"]]?: boolean;
};

export type IncludeClause<
    TData extends Database<any>,
    TStore extends Store<any>,
> = {
    [K in RelationFields<
        TStore["fields"]
    >]?: TStore["fields"][K] extends AnyRelation<infer D>
        ? boolean | Query<TData, TData["stores"][D["to"]["name"]]>
        : never;
};

/**
 * Union of different order by modes
 */
export type OrderBy = "asc" | "dsc";

/**
 * Type helper to generate an object of the valid fields that can be ordered.
 */
export type OrderByClause<TStore extends Store<any>> = {
    [K in keyof PrimitiveFields<TStore["fields"]>]?: OrderBy;
};

/**
 * Object type for defining queries to the various stores
 */
export interface Query<T extends Database<any>, TStore extends Store<any>> {
    /**
     * Ways to filter the results to retrieve only certain documents.
     *
     * An empty where clause will cause all documents in the store to be returned.
     */
    where?: WhereClause<TStore>;
    /**
     * Allows you to enable/disable certain keys from appearing in the output.
     *
     * An empty select clause will cause all keys in each document to be returned.
     */
    select?: SelectClause<TStore>;
    /**
     * Allows you to perform joins on relations.
     *
     * An empty/partial include clause will cause non-included relations to have their scalar value.
     */
    include?: IncludeClause<T, TStore>;
    /**
     * Allows you to order the output by a key.
     *
     * Omitting this returns the documents in the order returned by IndexedDB.
     */
    orderBy?: OrderByClause<TStore>;

    /**
     * Limit the number of documents returned
     * @default Number.POSITIVE_INFINITY
     */
    limit?: number;
    /**
     * Skip the first `skip` documents
     * @default 0
     */
    skip?: number;
    /**
     * Limit the amount of recursive querying
     * @default 10
     */
    recursionLimit?: number;
}

/**
 * Type helper to match any query
 */
export type AnyQuery = Query<Database<any>, Store<any>>;

/**
 * Returns a union of all keys in an object whose values are true (or objects)
 */
export type TrueKeys<T> = T extends object
    ? keyof {
          [K in keyof T as T[K] extends true | object ? K : never]: never;
      }
    : never;

type SelectPick<
    TBase extends object,
    TSelect,
    TTrue extends TrueKeys<TSelect> = TrueKeys<TSelect>,
> = Simplify<
    Omit<
        Pick<TBase, If<IsNever<TTrue>, keyof TBase, TTrue>>,
        keyof {
            [K in keyof TSelect as TSelect[K] extends false ? K : never]: never;
        }
    >
>;

type SelectComponent<
    TStore extends Store<any>,
    TQuery extends AnyQuery,
> = "select" extends keyof TQuery
    ? If<
          IsUndefined<TQuery["select"]>,
          StoreColumns<TStore>,
          SelectPick<StoreColumns<TStore>, TQuery["select"]>
      >
    : StoreColumns<TStore>;

/**
 * Type helper for keys that should be included in the output (with their recursive values)
 */
type IncludePick<
    TDb extends Database<any>,
    TStore extends Store<any>,
    TBase extends object,
    TInclude,
    TTrue extends TrueKeys<TInclude> = TrueKeys<TInclude>,
> = Simplify<
    Omit<TBase, TTrue> & {
        [K in TTrue]: TStore["fields"][K] extends AnyRelation<infer D>
            ? RelationColumnTypeMap<
                  TInclude[K] extends true
                      ? StoreColumns<TDb["stores"][D["to"]["name"]]>
                      : TInclude[K] extends AnyQuery
                        ? QueryOutput<
                              TDb,
                              TDb["stores"][D["to"]["name"]],
                              TInclude[K]
                          >
                        : never,
                  false
              >[D["mode"]]
            : never;
    }
>;

/**
 * Component of the output type controlled by the include operation
 */
type IncludeComponent<
    TDb extends Database<any>,
    TStore extends Store<any>,
    TQuery extends AnyQuery,
    TSelect extends object,
> = "include" extends keyof TQuery
    ? If<
          IsUndefined<TQuery["include"]>,
          TSelect,
          IncludePick<TDb, TStore, TSelect, TQuery["include"]>
      >
    : TSelect;

/**
 * Type that reports the output from a query operation.
 *
 * This type is not indicative of whether or not this was a `findMany` or one
 */
export type QueryOutput<
    TDb extends Database<any>,
    TStore extends Store<any>,
    TQuery extends AnyQuery,
> = IncludeComponent<TDb, TStore, TQuery, SelectComponent<TStore, TQuery>>;

/**
 * Type that reports the output from a `findFirst` query
 */
export type FindFirstOutput<
    TDb extends Database<any>,
    TStore extends Store<any>,
    TQuery extends AnyQuery,
> = QueryOutput<TDb, TStore, TQuery> | undefined;

/**
 * Type that reports the output from a `findMany` query
 */
export type FindManyOutput<
    TDb extends Database<any>,
    TStore extends Store<any>,
    TQuery extends AnyQuery,
> = QueryOutput<TDb, TStore, TQuery>[];
