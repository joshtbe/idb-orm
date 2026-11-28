import {
    PrimaryKey,
    ValidValue,
    ValidKey,
    ObjectTag,
    TypeTag,
    Type,
    Property,
} from "../field";
import { Dict, Keyof } from "../util-types";
import { InvalidConfigError } from "../error";
import { FindPrimaryKey } from "./model-types";
import { BaseModel } from "./base-model";

export class Model<
    Name extends string,
    F extends Dict<ValidValue>,
    Primary extends FindPrimaryKey<F> = FindPrimaryKey<F>,
> extends BaseModel<Name, F, Primary> {
    protected static readonly SYMBOL = Symbol.for("model");
    private readonly symbol = Model.SYMBOL;

    readonly baseSchema: ObjectTag;
    readonly primaryKey: Primary;
    readonly primaryKeyDef: PrimaryKey<boolean, ValidKey>;

    constructor(
        public readonly name: Name,
        private readonly fields: F,
    ) {
        super();
        let foundPrimary = false;
        const props: Dict<TypeTag> = {};

        // Generate a set of all models this one is linked to
        for (const key in this.fields) {
            if (!Object.hasOwn(this.fields, key)) continue;

            if (key.length === 0) {
                throw new InvalidConfigError(
                    `Model '${this.name}' has an empty-string field key. This is not allowed.`,
                );
            }
            const item = this.fields[key];
            if (PrimaryKey.is(item)) {
                if (foundPrimary) {
                    throw new InvalidConfigError(
                        `Model ${this.name} has more than one primary key.`,
                    );
                }
                this.primaryKey = key as Primary;
                this.primaryKeyDef = item;
                foundPrimary = true;
                if (!item.isGenerated()) {
                    props[key] = item.type;
                }
            } else if (Property.is(item)) {
                props[key] = item.type;
            }
        }

        this.primaryKey ??= "" as Primary;
        this.primaryKeyDef ??= undefined as any;

        if (!foundPrimary || !this.primaryKey || !this.primaryKeyDef) {
            throw new InvalidConfigError(
                `Model ${this.name} has no primary key`,
            );
        }
        this.baseSchema = Type.object(props);
    }

    build(): void {
        const props: Dict<TypeTag> = {
            [this.primaryKey]: this.primaryKeyDef.type,
        };

        for (const [key, relation] of this.relations()) {
            if (!relation.schema) {
                throw new InvalidConfigError(
                    `Schema for relation on key '${key}' not found.`,
                );
            }
            props[key] = relation.schema;
        }

        this.buildModel(Type.object(props));
    }

    /**
     * Generator for all of the entries present on the model
     */
    *entries(): Generator<[key: string, value: ValidValue]> {
        for (const key in this.fields) {
            if (!Object.hasOwn(this.fields, key)) continue;
            yield [key, this.fields[key]];
        }
    }

    get<K extends Keyof<F>>(key: K): F[K] {
        return this.fields[key];
    }

    instantiateDefaults(payload: Dict): Dict {
        for (const [key, entry] of this.entries()) {
            if (
                Property.is(entry) &&
                !payload[key] &&
                entry.hasDefaultValue()
            ) {
                payload[key] = entry.getDefaultValue();
            }
        }
        return payload;
    }

    static is<
        Name extends string,
        Fields extends Dict<ValidValue>,
        Primary extends FindPrimaryKey<Fields> = FindPrimaryKey<Fields>,
    >(value: object): value is Model<Name, Fields, Primary> {
        return super.is(value) && (value as any)?.symbol === this.SYMBOL;
    }
}
