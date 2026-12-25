import { HasDefault } from "../defaulted";
import {
    IDBSchema,
    IndexedDbStorable,
    Tag,
    ValidPrimaryKey,
    Type,
} from "../typing";
import {
    DefinedGenerator,
    FalseDefault,
    MaybeGenerator,
    Primitive,
} from "../util-types";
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

export class ScalarField<
    T extends IndexedDbStorable = IndexedDbStorable,
    TDef extends ScalarDefinition = ScalarDefinition,
> {
    readonly isReadonly: TDef["readonly"];
    readonly isUnique: TDef["unique"];
    protected readonly defaultGen?: DefinedGenerator<T>;
    protected readonly computeDef?: ComputeDefinition<T>;
    protected readonly schema: IDBSchema<T>;

    constructor(type: IDBSchema<T>, def: TDef) {
        this.isReadonly = def.readonly;
        this.isUnique = def.unique;
        this.schema = type;
    }

    isValid(value: unknown): value is T {
        return this.schema.validate(value);
    }

    // =======================
    // DEFINITION HELPERS
    // =======================

    default<D extends NonNullable<typeof this.defaultGen>>(gen: D) {
        return new ScalarField(this.schema, {
            readonly: this.isReadonly,
            defaultValue: gen as unknown as typeof gen extends () => any
                ? () => Exclude<T, undefined>
                : Exclude<T, undefined>,
            unique: this.isUnique,
        });
    }

    array<TStore extends IndexedDbStorable>(
        this: ScalarField<TStore, ScalarDefinition & { unique: false }>,
    ) {
        return new ScalarField(Type.array(this.schema), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    set<TStore extends IndexedDbStorable>(
        this: ScalarField<TStore, ScalarDefinition & { unique: false }>,
    ) {
        return ScalarField.define(Type.set(this.schema), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    optional() {
        return new ScalarField(Type.optional(this.schema), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    required() {
        return new ScalarField(Type.required(this.schema), {
            readonly: this.isReadonly,
            unique: this.isUnique,
        });
    }

    readonly() {
        return new ScalarField(this.schema, {
            readonly: true,
            unique: this.isUnique,
        });
    }

    writable() {
        return new ScalarField(this.schema, {
            readonly: false,
            unique: this.isUnique,
        });
    }

    unique<TPrim extends Primitive>(
        this: ScalarField<TPrim, ScalarDefinition>,
    ) {
        if (!this.schema.isPrimitive()) {
            throw new Error(
                `Unique fields must be primitive, scalar field of type ${this.schema} is not primitive.`,
            );
        }
        return new ScalarField(this.schema, {
            readonly: this.isReadonly,
            unique: true,
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
            defaultValue: this.defaultGen as TDef["defaultValue"],
        });
    }

    primary<
        P extends Omit<PrimaryKeyInput<Extract<T, ValidPrimaryKey>>, "tag">,
    >(this: ScalarField<ValidPrimaryKey, ScalarDefinition>, input?: P) {
        switch (this.schema.tag) {
            case Tag.NUMBER:
            case Tag.STRING:
            case Tag.DATE:
                return PrimaryKey.create(
                    this.schema,
                    input ?? {},
                ) as T extends ValidPrimaryKey
                    ? PrimaryKey<{
                          type: T;
                          hasDefault: HasDefault<P>;
                      }>
                    : never;
            default:
                throw new Error(`Type ${this.schema} cannot be a primary key`);
        }
    }

    static define<T extends IndexedDbStorable, O extends ScalarInput = {}>(
        tag: IDBSchema<T>,
        opts?: O,
    ) {
        return new ScalarField(tag, {
            unique: (opts?.unique ?? false) as FalseDefault<O["unique"]>,
            readonly: (opts?.readonly ?? false) as FalseDefault<O["readonly"]>,
        });
    }
}
