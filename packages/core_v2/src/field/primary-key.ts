import { Defaulted, DefaultInput, HasDefault } from "../typing/defaulted";
import { StoreError } from "../utils/error";
import {
    IDBSchema,
    IDBSchemaInput,
    Tag,
    Type,
    ValidPrimaryKey,
} from "../validator";
import { getDate, uuid } from "../utils";
import { If } from "../typing";

export const generatorMap = {
    [Tag.NUMBER]: {
        autoIncrement: null,
        now: Date.now,
    },
    [Tag.STRING]: {
        UUIDv4: uuid,
    },
    [Tag.DATE]: {
        now: getDate,
    },
} as const;

export type GeneratorMap = typeof generatorMap;
type GeneratorKeys<T> = T extends keyof GeneratorMap
    ? Extract<keyof GeneratorMap[T], string>
    : never;

export interface PrimaryKeyDefinition extends Defaulted {
    type: ValidPrimaryKey;
}

type PrimaryKeyDefault<T extends ValidPrimaryKey> =
    | (() => T)
    | GeneratorKeys<IDBSchema<T>["tag"]>;

export interface PrimaryKeyInput<
    I extends ValidPrimaryKey,
    O extends ValidPrimaryKey = I,
> extends DefaultInput<PrimaryKeyDefault<I>> {
    tag: IDBSchemaInput<I, O>;
}

export class PrimaryKey<
    T extends PrimaryKeyDefinition = PrimaryKeyDefinition,
> extends IDBSchema<
    If<T["hasDefault"], T["type"] | undefined, T["type"]>,
    T["type"]
> {
    readonly generator?: PrimaryKeyDefault<T["type"]>;
    readonly hasDefault: T["hasDefault"];

    protected readonly autoIncrementData?:
        | {
              loaded: false;
              value?: never;
          }
        | { loaded: true; value: number };

    constructor(input: PrimaryKeyInput<T["type"]>) {
        super(
            input.defaultValue
                ? Type.default(new IDBSchema(input.tag))
                : input.tag,
        );
        this.generator = input.defaultValue;
        this.hasDefault = !!input.defaultValue;
        if (this.generator) {
            if (typeof this.generator === "string") {
                if (
                    !Object.hasOwn(
                        generatorMap[this.tag as keyof GeneratorMap] ?? {},
                        this.generator,
                    )
                ) {
                    throw new StoreError(
                        "INVALID_CONFIG",
                        "Type mismatch between primary key type and generator function.",
                    );
                } else if (this.generator === "autoIncrement") {
                    this.autoIncrementData = {
                        loaded: false,
                    };
                }
            }
        }
    }

    default(gen: PrimaryKeyDefault<T["type"]>) {
        const obj = { defaultValue: gen };
        return PrimaryKey.create<T["type"], T["type"], typeof obj>(
            Type.default(this),
            obj,
        );
    }

    static create<
        I extends ValidPrimaryKey,
        O extends ValidPrimaryKey,
        T extends Omit<PrimaryKeyInput<I>, "tag">,
    >(tag: IDBSchemaInput<I, O>, input: T) {
        return new PrimaryKey<{
            type: I;
            hasDefault: HasDefault<T>;
        }>({ tag, ...input });
    }
}

export type PrimaryKeyFields<T> = Extract<
    keyof {
        [K in keyof T as T[K] extends PrimaryKey ? K : never]: true;
    },
    string
>;
