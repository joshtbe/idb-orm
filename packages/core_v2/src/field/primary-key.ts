import { Defaulted, DefaultInput, HasDefault } from "../defaulted";
import { StoreError } from "../error";
import { Tag, Tagged, ValidPrimaryKey } from "../typing";
import { getDate, uuid } from "../utils";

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
    | GeneratorKeys<Tagged<T, any, any>["tag"]>;

export interface PrimaryKeyInput<
    I extends ValidPrimaryKey,
> extends DefaultInput<PrimaryKeyDefault<I>> {
    tag: Tagged<I, any, any>;
}

export class PrimaryKey<T extends PrimaryKeyDefinition = PrimaryKeyDefinition> {
    readonly tag: Tagged<T["type"], any, any>;
    readonly generator?: PrimaryKeyDefault<T["type"]>;
    readonly hasDefault: T["hasDefault"];

    protected readonly autoIncrementData?:
        | {
              loaded: false;
              value?: never;
          }
        | { loaded: true; value: number };

    constructor(input: PrimaryKeyInput<T["type"]>) {
        this.tag = input.tag;
        this.generator = input.defaultValue;
        this.hasDefault = !!input.defaultValue;
        if (this.generator) {
            if (typeof this.generator === "string") {
                if (
                    !Object.hasOwn(
                        generatorMap[this.tag.tag as keyof GeneratorMap] ?? {},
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
        return PrimaryKey.create(this.tag, {
            defaultValue: gen,
        });
    }

    static create<
        I extends ValidPrimaryKey,
        T extends Omit<PrimaryKeyInput<I>, "tag">,
    >(tag: Tagged<I, any, any>, input: T) {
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
