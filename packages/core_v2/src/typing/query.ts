import { Database } from "../db";
import { Store } from "../store";

import {
    FieldType,
    PrimaryKey,
    PrimitiveFields,
    Relation,
    RelationColumnType,
    RelationFields,
    ScalarField,
} from "../field";

export type WhereClauseFilter<T> = T | ((input: T) => boolean);

export type WhereClause<TStore extends Store<any>> = {
    [K in keyof TStore["fields"]]?: TStore["fields"][K] extends
        | PrimaryKey
        | ScalarField
        ? WhereClauseFilter<FieldType<TStore["fields"][K]>>
        : TStore["fields"][K] extends
                | Relation<infer D>
                | (() => Relation<infer D>)
          ? WhereClauseFilter<RelationColumnType<D>>
          : never;
};

export type SelectClause<
    TData extends Database<any>,
    TStore extends Store<any>,
> = {
    [K in keyof TStore["fields"]]?: TStore["fields"][K] extends
        | Relation<infer D>
        | (() => Relation<infer D>)
        ? boolean | Query<TData, TData["stores"][D["to"]["name"]]>
        : boolean;
};

export type IncludeClause<
    TData extends Database<any>,
    TStore extends Store<any>,
> = {
    [K in RelationFields<TStore["fields"]>]?: TStore["fields"][K] extends
        | Relation<infer D>
        | (() => Relation<infer D>)
        ? boolean | Query<TData, TData["stores"][D["to"]["name"]]>
        : never;
};

/**
 * Union of different order by modes
 */
export type OrderBy = "asc" | "dsc";

export type OrderByClause<TStore extends Store<any>> = {
    [K in keyof PrimitiveFields<TStore["fields"]>]?: OrderBy;
};

/**
 * Object type for defining queries to the various stores
 */
export interface Query<T extends Database<any>, TStore extends Store<any>> {
    where?: WhereClause<TStore>;
    select?: SelectClause<T, TStore>;
    include?: IncludeClause<T, TStore>;
    orderBy?: OrderByClause<TStore>;

    limit?: number;
    skip?: number;
}
