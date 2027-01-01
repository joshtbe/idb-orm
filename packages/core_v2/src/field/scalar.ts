import { HasDefault } from "../typing/defaulted";
import {
    IDBSchema,
    IndexedDbStorable,
    Tag,
    ValidPrimaryKey,
    Type,
    IDBSchemaInput,
} from "../validator";
import {
    DefinedGenerator,
    FalseDefault,
    MaybeGenerator,
    Primitive,
} from "../typing/util-types";
import { PrimaryKey, PrimaryKeyInput } from "./primary-key";

export type ComputeCondition = "create" | "update";

export interface ComputeDefinition<T> {
    compute: DefinedGenerator<T>;
    computeCondition: ComputeCondition;
}

export interface ScalarDefinition {
    readonly: boolean;
    defaultValue?: MaybeGenerator<any>;
    compute?: ComputeDefinition<any>;
    unique: boolean;
}

type Mappable = number | string | Date | bigint | boolean;

export type ScalarFields<T> = Extract<
    keyof {
        [K in keyof T as T[K] extends ScalarField<infer D, any>
            ? D extends Mappable
                ? K
                : never
            : never]: true;
    },
    string
>;

interface ScalarInput<T = any> {
    readonly?: boolean;
    unique?: boolean;
    defaultValue?: MaybeGenerator<T>;
}

// FIXME: Add back in typing for default fields

export class ScalarField<
    TIn extends IndexedDbStorable = IndexedDbStorable,
    TOut extends IndexedDbStorable = TIn,
    TDef extends ScalarDefinition = ScalarDefinition,
> extends IDBSchema<TIn, TOut> {
    readonly isReadonly: TDef["readonly"];
    readonly isUnique: TDef["unique"];
    protected readonly defaultGen?: DefinedGenerator<TIn>;
    protected readonly computeDef?: ComputeDefinition<TOut>;

    constructor(schema: IDBSchemaInput<TIn, TOut>, def: TDef) {
        super(schema);
        this.isReadonly = def.readonly;
        this.isUnique = def.unique;
    }

    // =======================
    // DEFINITION HELPERS
    // =======================

    default<D extends NonNullable<typeof this.defaultGen>>(gen: D) {
        return new ScalarField(Type.default(this), {
            readonly: this.isReadonly,
            defaultValue: gen as unknown as typeof gen extends () => any
                ? () => Exclude<TIn, undefined>
                : Exclude<TIn, undefined>,
            unique: this.isUnique,
        });
    }

    array<TStore extends IndexedDbStorable>(
        this: ScalarField<TStore, TStore, TDef & { unique: false }>,
    ) {
        return new ScalarField(Type.array(this), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    set<TStore extends IndexedDbStorable>(
        this: ScalarField<TStore, TStore, TDef & { unique: false }>,
    ) {
        return ScalarField.define(Type.set(this), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    optional() {
        return new ScalarField(Type.optional(this), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    required() {
        return new ScalarField(Type.required(this), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    readonly() {
        return new ScalarField(this, {
            readonly: true,
            unique: this.isUnique,
        });
    }

    writable() {
        return new ScalarField(this, {
            readonly: false,
            unique: this.isUnique,
        });
    }

    unique<TPrim extends Primitive>(this: ScalarField<TPrim, TPrim, TDef>) {
        if (!this.isPrimitive()) {
            throw new Error(
                `Unique fields must be primitive, scalar field of type ${this} is not primitive.`,
            );
        }
        return new ScalarField(this, {
            readonly: this.isReadonly,
            unique: true as const,
        });
    }

    primary<
        P extends Omit<PrimaryKeyInput<Extract<TIn, ValidPrimaryKey>>, "tag">,
    >(
        this: ScalarField<ValidPrimaryKey, ValidPrimaryKey, ScalarDefinition>,
        input?: P,
    ) {
        switch (this.tag) {
            case Tag.NUMBER:
            case Tag.STRING:
            case Tag.DATE:
                return PrimaryKey.create(
                    this,
                    input ?? {},
                ) as TIn extends ValidPrimaryKey
                    ? PrimaryKey<{
                          type: TIn;
                          hasDefault: HasDefault<P>;
                      }>
                    : never;
            default:
                throw new Error(`Type ${this} cannot be a primary key`);
        }
    }

    static define<
        TIn extends IndexedDbStorable,
        TOut extends IndexedDbStorable = TIn,
        O extends ScalarInput = {},
    >(schema: IDBSchemaInput<TIn, TOut>, opts?: O) {
        return new ScalarField(schema, {
            unique: (opts?.unique ?? false) as FalseDefault<O["unique"]>,
            readonly: (opts?.readonly ?? false) as FalseDefault<O["readonly"]>,
        });
    }
}
