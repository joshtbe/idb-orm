import {
    invertRelationMode,
    ReferencableFields,
    Relation,
    RelationFields,
    ScalarField,
} from "./field";
import { Store } from "./store";
import { getDate } from "./utils";
import { StorableKey, Type } from "./validator";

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
